import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import {
  NOTE_GENERATION_TYPES,
  QUESTION_TYPES,
} from "@/lib/notes/note-utils";
import { evaluateSubjectiveAnswer } from "@/lib/ai/generators/question-generator";
import { withTransientDbRetry } from "@/lib/server/study-service";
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
  if (!isValidId(id)) return jsonError("Invalid resource ID.", 400);

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  const questionId = typeof body?.questionId === "string" ? body.questionId : "";
  const userAnswer =
    typeof body?.userAnswer === "string" ? body.userAnswer.trim() : "";

  if (!questionId || !userAnswer) {
    return jsonError(
      "Question ID and a written answer are required for AI study feedback.",
      400
    );
  }

  try {
    const generation = await withTransientDbRetry(() =>
      prisma.noteGeneration.findFirst({
        where: { id, userId },
        include: {
          document: {
            include: {
              chunks: { orderBy: { chunkIndex: "asc" }, take: 6 },
            },
          },
        },
      })
    );

    if (!generation || generation.type !== NOTE_GENERATION_TYPES.QUESTIONS) {
      return jsonError("Practice question set not found.", 404);
    }

    const questions = Array.isArray(generation.generatedContent?.questions)
      ? generation.generatedContent.questions
      : [];
    const targetQ = questions.find((q) => q.id === questionId);

    if (!targetQ || targetQ.type === QUESTION_TYPES.MCQ) {
      return jsonError("Subjective question not found.", 404);
    }

    const result = await evaluateSubjectiveAnswer({
      question: targetQ.question,
      expectedAnswer: targetQ.expectedAnswer || targetQ.modelAnswer || "",
      keyPoints: targetQ.keyPoints || [],
      userAnswer: userAnswer.slice(0, 3000),
      chunks: generation.document?.chunks || [],
    });

    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(
      err,
      "Failed to generate subjective answer feedback.",
      "POST /api/note-generations/[id]/feedback"
    );
  }
}
