import { NextResponse } from "next/server";
import { connection } from "next/server";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import { NOTE_GENERATION_TYPES } from "@/lib/notes/note-utils";
import { serializeNoteGeneration } from "@/lib/server/notes-service";
import { withTransientDbRetry } from "@/lib/server/study-service";
import { handleApiError, isValidId, jsonError } from "@/lib/server/api-helpers";

export async function GET(request) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const documentId = searchParams.get("documentId");

  const where = { userId };

  if (type && type !== "ALL") {
    if (!NOTE_GENERATION_TYPES[type]) {
      return jsonError("Invalid resource generation type filter.", 400);
    }
    where.type = type;
  }

  if (documentId) {
    if (!isValidId(documentId)) {
      return jsonError("Invalid document ID filter.", 400);
    }
    where.documentId = documentId;
  }

  try {
    const rows = await withTransientDbRetry(() =>
      prisma.noteGeneration.findMany({
        where,
        include: {
          document: { select: { id: true, title: true, subjectId: true } },
          _count: { select: { flashcards: true, attempts: true } },
        },
        orderBy: [{ createdAt: "desc" }],
      })
    );

    return NextResponse.json(
      {
        generations: rows.map((g) =>
          serializeNoteGeneration(g, { includeContent: false })
        ),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(
      error,
      "Failed to load generated study resources.",
      "GET /api/note-generations"
    );
  }
}
