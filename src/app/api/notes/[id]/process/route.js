import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireApiSession } from "@/lib/auth-server";
import {
  getOwnedNoteDocument,
  processNoteDocument,
} from "@/lib/server/notes-service";
import { handleApiError, isValidId, jsonError } from "@/lib/server/api-helpers";

export const maxDuration = 60;

export async function POST(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid note document ID.", 400);

  try {
    await getOwnedNoteDocument(id, userId);
    const document = await processNoteDocument(id, userId);
    revalidatePath("/notes");
    revalidatePath(`/notes/${id}`);
    return NextResponse.json({ document });
  } catch (error) {
    return handleApiError(
      error,
      "Failed to process document.",
      "POST /api/notes/[id]/process"
    );
  }
}
