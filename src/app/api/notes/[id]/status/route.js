import { NextResponse } from "next/server";
import { connection } from "next/server";
import { requireApiSession } from "@/lib/auth-server";
import { getShortLivedAccessUrl } from "@/lib/storage/note-storage";
import {
  getOwnedNoteDocument,
  serializeNoteDocument,
} from "@/lib/server/notes-service";
import { handleApiError, isValidId, jsonError } from "@/lib/server/api-helpers";

export async function GET(request, context) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid note document ID.", 400);

  try {
    const doc = await getOwnedNoteDocument(id, userId);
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
        fileAccess,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(
      error,
      "Failed to check document status.",
      "GET /api/notes/[id]/status"
    );
  }
}
