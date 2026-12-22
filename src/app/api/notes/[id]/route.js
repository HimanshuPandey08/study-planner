import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import { MAX_NOTE_TITLE_LENGTH } from "@/lib/notes/note-utils";
import {
  deletePrivateNoteFile,
  getShortLivedAccessUrl,
} from "@/lib/storage/note-storage";
import {
  getOwnedNoteDocument,
  serializeNoteDocument,
  serializeNoteGeneration,
} from "@/lib/server/notes-service";
import { getAiDiagnostics } from "@/lib/ai/ai-config";
import {
  handleApiError,
  isValidId,
  jsonError,
  parseJsonBody,
} from "@/lib/server/api-helpers";

export async function GET(request, context) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid note document ID.", 400);

  try {
    const doc = await getOwnedNoteDocument(id, userId, {
      includeChunks: true,
      includeGenerations: true,
    });

    const fileAccess = await getShortLivedAccessUrl({
      documentId: doc.id,
      userId,
      storageProvider: doc.storageProvider,
      storageKey: doc.storageKey,
      ttlSeconds: 180,
    });

    return NextResponse.json(
      {
        document: serializeNoteDocument(doc),
        chunksPreview: (doc.chunks || []).slice(0, 6).map((c) => ({
          id: c.id,
          chunkIndex: c.chunkIndex,
          pageStart: c.pageStart,
          pageEnd: c.pageEnd,
          charCount: c.charCount,
          excerpt: c.content.slice(0, 320),
        })),
        generations: (doc.generations || []).map((g) =>
          serializeNoteGeneration(g, { includeContent: false })
        ),
        fileAccess,
        ai: getAiDiagnostics(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(
      error,
      "Failed to load document details.",
      "GET /api/notes/[id]"
    );
  }
}

export async function PATCH(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid note document ID.", 400);

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const existing = await getOwnedNoteDocument(id, userId);
    const updates = {};

    if (body.title !== undefined) {
      const cleanTitle = typeof body.title === "string" ? body.title.trim() : "";
      if (!cleanTitle) {
        return jsonError("Document title cannot be empty.", 400);
      }
      if (cleanTitle.length > MAX_NOTE_TITLE_LENGTH) {
        return jsonError(
          `Document title must be ${MAX_NOTE_TITLE_LENGTH} characters or fewer.`,
          400
        );
      }
      updates.title = cleanTitle;
    }

    if (body.subjectId !== undefined) {
      if (body.subjectId === null || body.subjectId === "") {
        updates.subjectId = null;
      } else {
        const subject = await prisma.subject.findFirst({
          where: { id: String(body.subjectId), userId },
          select: { id: true },
        });
        if (!subject) {
          return jsonError("Selected subject was not found.", 400);
        }
        updates.subjectId = subject.id;
      }
    }

    if (Object.keys(updates).length === 0) {
      return jsonError("No valid update fields supplied.", 400);
    }

    const updated = await prisma.noteDocument.update({
      where: { id: existing.id },
      data: updates,
      include: {
        _count: { select: { generations: { where: { status: "READY" } } } },
      },
    });

    revalidatePath("/notes");
    revalidatePath(`/notes/${existing.id}`);
    return NextResponse.json({ document: serializeNoteDocument(updated) });
  } catch (err) {
    return handleApiError(
      err,
      "Failed to update document.",
      "PATCH /api/notes/[id]"
    );
  }
}

export async function DELETE(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid note document ID.", 400);

  try {
    const existing = await prisma.noteDocument.findFirst({
      where: { id, userId },
      select: { id: true, storageProvider: true, storageKey: true },
    });
    if (!existing) {
      return jsonError("Note document not found.", 404);
    }

    await prisma.noteDocument.delete({ where: { id: existing.id } });
    await deletePrivateNoteFile({
      storageProvider: existing.storageProvider,
      storageKey: existing.storageKey,
    });

    revalidatePath("/notes");
    return NextResponse.json({ deletedId: existing.id });
  } catch (err) {
    return handleApiError(
      err,
      "Failed to delete document.",
      "DELETE /api/notes/[id]"
    );
  }
}
