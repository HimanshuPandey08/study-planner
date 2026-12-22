import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import {
  NOTE_GENERATION_TYPES,
  QUESTION_TYPES,
} from "@/lib/notes/note-utils";
import { serializePracticeAttempt } from "@/lib/server/notes-service";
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
    const generation = await withTransientDbRetry(() =>
      prisma.noteGeneration.findFirst({
        where: { id, userId },
        select: { id: true },
      })
    );
    if (!generation) {
      return jsonError("Practice resource not found.", 404);
    }

    const attempts = await withTransientDbRetry(() =>
      prisma.practiceAttempt.findMany({
        where: { generationId: id, userId },
        orderBy: [{ completedAt: "desc" }],
        take: 25,
      })
    );

    return NextResponse.json(
      { attempts: attempts.map(serializePracticeAttempt) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(
      error,
      "Failed to load practice attempts.",
      "GET /api/note-generations/[id]/attempts"
    );
  }
}

export async function POST(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid resource ID.", 400);

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const generation = await withTransientDbRetry(() =>
      prisma.noteGeneration.findFirst({
        where: { id, userId },
        select: {
          id: true,
          type: true,
          generatedContent: true,
        },
      })
    );

    if (!generation || generation.type !== NOTE_GENERATION_TYPES.QUESTIONS) {
      return jsonError("Practice question set not found.", 404);
    }

    const questions = Array.isArray(generation.generatedContent?.questions)
      ? generation.generatedContent.questions
      : [];

    if (questions.length === 0) {
      return jsonError("No questions found in this practice set.", 422);
    }

    const questionType =
      generation.generatedContent?.questionType || QUESTION_TYPES.MCQ;
    const rawAnswers =
      body?.answers && typeof body.answers === "object" && !Array.isArray(body.answers)
        ? body.answers
        : {};

    let score = 0;
    const evaluatedAnswers = [];

    for (const q of questions) {
      const submitted = rawAnswers[q.id];
      if (questionType === QUESTION_TYPES.MCQ) {
        const selectedIndex =
          submitted !== undefined && submitted !== null && submitted !== ""
            ? Number(submitted)
            : null;
        const isCorrect =
          Number.isInteger(selectedIndex) &&
          selectedIndex === q.correctOptionIndex;
        if (isCorrect) score += 1;

        evaluatedAnswers.push({
          questionId: q.id,
          type: QUESTION_TYPES.MCQ,
          selectedIndex: Number.isInteger(selectedIndex) ? selectedIndex : null,
          correctOptionIndex: q.correctOptionIndex,
          isCorrect,
        });
      } else {
        const textResponse =
          typeof submitted === "string"
            ? submitted.trim().slice(0, 4000)
            : "";
        const selfChecked = Boolean(body?.selfCheckedIds?.includes?.(q.id));
        if (selfChecked) score += 1;
        evaluatedAnswers.push({
          questionId: q.id,
          type: questionType,
          responseText: textResponse,
          selfMarkedReady: selfChecked,
        });
      }
    }

    const totalQuestions = questions.length;
    const accuracy =
      totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

    const created = await prisma.practiceAttempt.create({
      data: {
        userId,
        generationId: generation.id,
        score,
        totalQuestions,
        accuracy,
        answers: evaluatedAnswers,
      },
    });

    revalidatePath("/notes");
    revalidatePath(`/notes/resources/${generation.id}`);
    return NextResponse.json(
      { attempt: serializePracticeAttempt(created) },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(
      err,
      "Failed to save practice attempt.",
      "POST /api/note-generations/[id]/attempts"
    );
  }
}
