import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import { sanitizeEditedGenerationContent } from "@/lib/ai/validators/ai-output-validator";
import { serializeNoteGeneration } from "@/lib/server/notes-service";
import { withTransientDbRetry } from "@/lib/server/study-service";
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
  if (!isValidId(id)) return jsonError("Invalid resource ID.", 400);

  try {
    const row = await withTransientDbRetry(() =>
      prisma.noteGeneration.findFirst({
        where: { id, userId },
        include: {
          document: { select: { id: true, title: true, subjectId: true } },
          flashcards: { orderBy: { cardIndex: "asc" } },
          attempts: { orderBy: { completedAt: "desc" }, take: 15 },
        },
      })
    );

    if (!row) return jsonError("Generated study resource not found.", 404);

    return NextResponse.json(
      { generation: serializeNoteGeneration(row) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(
      error,
      "Failed to load generated resource.",
      "GET /api/note-generations/[id]"
    );
  }
}

export async function PATCH(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid resource ID.", 400);

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const existing = await withTransientDbRetry(() =>
      prisma.noteGeneration.findFirst({
        where: { id, userId },
      })
    );
    if (!existing) {
      return jsonError("Generated study resource not found.", 404);
    }

    const updates = {};

    if (body.title !== undefined) {
      const cleanTitle = typeof body.title === "string" ? body.title.trim() : "";
      if (!cleanTitle || cleanTitle.length > 140) {
        return jsonError(
          "Resource title must be between 1 and 140 characters.",
          400
        );
      }
      updates.title = cleanTitle;
    }

    // Persist user edits separately in editedContent, never overwriting original generatedContent
    if (body.editedContent !== undefined) {
      updates.editedContent = sanitizeEditedGenerationContent(
        body.editedContent,
        existing.type
      );
    }

    if (Object.keys(updates).length === 0) {
      return jsonError("No valid update fields supplied.", 400);
    }

    const updated = await prisma.noteGeneration.update({
      where: { id: existing.id },
      data: updates,
      include: {
        document: { select: { id: true, title: true, subjectId: true } },
        flashcards: { orderBy: { cardIndex: "asc" } },
        attempts: { orderBy: { completedAt: "desc" }, take: 15 },
      },
    });

    revalidatePath(`/notes/${existing.documentId}`);
    revalidatePath(`/notes/resources/${existing.id}`);
    return NextResponse.json({ generation: serializeNoteGeneration(updated) });
  } catch (err) {
    return handleApiError(
      err,
      "Failed to update resource.",
      "PATCH /api/note-generations/[id]"
    );
  }
}

export async function DELETE(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid resource ID.", 400);

  try {
    const existing = await prisma.noteGeneration.findFirst({
      where: { id, userId },
      select: { id: true, documentId: true },
    });
    if (!existing) {
      return jsonError("Generated study resource not found.", 404);
    }

    await prisma.noteGeneration.delete({ where: { id: existing.id } });
    revalidatePath("/notes");
    revalidatePath(`/notes/${existing.documentId}`);
    return NextResponse.json({ deletedId: existing.id });
  } catch (err) {
    return handleApiError(
      err,
      "Failed to delete resource.",
      "DELETE /api/note-generations/[id]"
    );
  }
}
