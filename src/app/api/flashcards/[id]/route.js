import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import { FLASHCARD_REVIEW_STATUS } from "@/lib/notes/note-utils";
import { serializeFlashcard } from "@/lib/server/notes-service";
import { withTransientDbRetry } from "@/lib/server/study-service";
import {
  handleApiError,
  isValidId,
  jsonError,
  parseJsonBody,
} from "@/lib/server/api-helpers";

export async function PATCH(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid flashcard ID.", 400);

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  const reviewStatus = body?.reviewStatus;
  if (!FLASHCARD_REVIEW_STATUS[reviewStatus]) {
    return jsonError(
      "Review status must be UNREVIEWED, KNOWN, or NEEDS_REVISION.",
      400
    );
  }

  try {
    const existing = await withTransientDbRetry(() =>
      prisma.flashcard.findFirst({
        where: {
          id,
          generation: { userId },
        },
        select: { id: true, generationId: true },
      })
    );

    if (!existing) {
      return jsonError("Flashcard not found.", 404);
    }

    const updated = await prisma.flashcard.update({
      where: { id: existing.id },
      data: { reviewStatus },
    });

    revalidatePath(`/notes/resources/${existing.generationId}`);
    return NextResponse.json({ flashcard: serializeFlashcard(updated) });
  } catch (err) {
    return handleApiError(
      err,
      "Failed to update flashcard progress.",
      "PATCH /api/flashcards/[id]"
    );
  }
}
