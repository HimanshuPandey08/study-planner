import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireApiSession } from "@/lib/auth-server";
import {
  FLASHCARD_DIFFICULTIES,
  NOTE_GENERATION_TYPES,
} from "@/lib/notes/note-utils";
import { generateResourceForDocument } from "@/lib/server/generation-service";
import {
  handleApiError,
  isValidId,
  jsonError,
  parseJsonBody,
} from "@/lib/server/api-helpers";

export const maxDuration = 60;

export async function POST(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid note document ID.", 400);

  const { data: body, error } = await parseJsonBody(request);
  const rawBody = error ? {} : body;
  const count = Math.min(30, Math.max(3, Number(rawBody.count) || 10));
  const difficulty = Object.values(FLASHCARD_DIFFICULTIES).includes(
    rawBody.difficulty
  )
    ? rawBody.difficulty
    : FLASHCARD_DIFFICULTIES.MIXED;
  const topic =
    typeof rawBody.topic === "string" ? rawBody.topic.trim().slice(0, 120) : "";

  try {
    const generation = await generateResourceForDocument({
      documentId: id,
      userId,
      type: NOTE_GENERATION_TYPES.FLASHCARDS,
      settings: { count, difficulty, topic },
    });
    revalidatePath("/notes");
    revalidatePath(`/notes/${id}`);
    return NextResponse.json({ generation }, { status: 201 });
  } catch (err) {
    return handleApiError(
      err,
      "Failed to generate flashcards.",
      "POST /api/notes/[id]/generate/flashcards"
    );
  }
}
