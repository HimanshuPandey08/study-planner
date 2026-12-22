import { NextResponse } from "next/server";
import { connection } from "next/server";
import { requireApiSession } from "@/lib/auth-server";
import { sanitizeFilenameForHeader } from "@/lib/notes/note-utils";
import {
  readPrivateNoteFile,
  verifyShortLivedFileToken,
} from "@/lib/storage/note-storage";
import { getOwnedNoteDocument } from "@/lib/server/notes-service";
import { handleApiError, isValidId, jsonError } from "@/lib/server/api-helpers";

export async function GET(request, context) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid note document ID.", 400);

  const token = new URL(request.url).searchParams.get("token");
  if (token && !verifyShortLivedFileToken(token, id, userId)) {
    return jsonError("File access link has expired or is invalid.", 403);
  }

  try {
    const doc = await getOwnedNoteDocument(id, userId);
    const fileBuffer = await readPrivateNoteFile({
      storageProvider: doc.storageProvider,
      storageKey: doc.storageKey,
    });

    const safeName = sanitizeFilenameForHeader(doc.originalFileName);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType || "application/octet-stream",
        "Content-Length": String(fileBuffer.length),
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Cache-Control": "private, no-store, no-cache, must-revalidate",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleApiError(
      error,
      "Failed to retrieve private document.",
      "GET /api/notes/[id]/file"
    );
  }
}
