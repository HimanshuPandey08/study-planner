import "server-only";
import prisma from "@/lib/prisma";
import {
  FLASHCARD_DIFFICULTIES,
  NOTE_GENERATION_STATUS,
  NOTE_GENERATION_TYPES,
  NOTE_PROCESSING_STATUS,
  QUESTION_TYPES,
  REVISION_DEPTHS,
  SUMMARY_LENGTHS,
} from "@/lib/notes/note-utils";
import { getGeminiApiKey, getGeminiModel } from "@/lib/ai/ai-config";
import { GeminiApiError } from "@/lib/ai/gemini";
import { generateSummaryFromChunks } from "@/lib/ai/generators/summary-generator";
import { generateRevisionFromChunks } from "@/lib/ai/generators/revision-generator";
import { generateFlashcardsFromChunks } from "@/lib/ai/generators/flashcard-generator";
import { generateQuestionsFromChunks } from "@/lib/ai/generators/question-generator";
import {
  AppHttpError,
  runDbTransaction,
  withTransientDbRetry,
} from "@/lib/server/study-service";
import { serializeNoteGeneration } from "@/lib/server/notes-service";

const DEDUPE_WINDOW_MS = 60 * 1000;

async function prepareDocumentForGeneration(documentId, userId, type) {
  const doc = await withTransientDbRetry(() =>
    prisma.noteDocument.findFirst({
      where: { id: documentId, userId },
      include: {
        chunks: {
          orderBy: { chunkIndex: "asc" },
        },
      },
    })
  );

  if (!doc) {
    throw new AppHttpError("Note document not found.", 404);
  }
  if (doc.processingStatus !== NOTE_PROCESSING_STATUS.READY || doc.chunks.length === 0) {
    throw new AppHttpError(
      doc.processingError ||
        "Document text must finish processing before generating AI study resources.",
      422
    );
  }

  // Deduplicate concurrent identical generation requests within 60s
  const cutoff = new Date(Date.now() - DEDUPE_WINDOW_MS);
  const inFlight = await prisma.noteGeneration.findFirst({
    where: {
      userId,
      documentId: doc.id,
      type,
      status: NOTE_GENERATION_STATUS.GENERATING,
      createdAt: { gte: cutoff },
    },
    select: { id: true },
  });

  if (inFlight) {
    throw new AppHttpError(
      "A generation of this type is already running for this document. Please wait a moment.",
      409
    );
  }

  return doc;
}

function deriveSourceReferencesFromContent(content, chunks) {
  if (Array.isArray(content?.sourceReferences) && content.sourceReferences.length > 0) {
    return content.sourceReferences;
  }
  const pages = new Set();
  for (const chunk of chunks) {
    if (Number.isInteger(chunk.pageStart)) pages.add(chunk.pageStart);
    if (Number.isInteger(chunk.pageEnd)) pages.add(chunk.pageEnd);
  }
  return Array.from(pages)
    .sort((a, b) => a - b)
    .slice(0, 15)
    .map((p) => ({ page: p, label: `Page ${p}` }));
}

export async function generateResourceForDocument({
  documentId,
  userId,
  type,
  settings = {},
  clientOverride = null,
}) {
  const doc = await prepareDocumentForGeneration(documentId, userId, type);
  const model = getGeminiModel();
  if (!clientOverride && !getGeminiApiKey()) {
    throw new GeminiApiError(
      "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to your server environment variables to enable AI Notes Studio generation.",
      { statusCode: 503, code: "GEMINI_API_KEY_MISSING", model }
    );
  }

  const defaultTitle =
    type === NOTE_GENERATION_TYPES.SUMMARY
      ? `${doc.title} — Summary`
      : type === NOTE_GENERATION_TYPES.REVISION
      ? `${doc.title} — Revision Notes`
      : type === NOTE_GENERATION_TYPES.FLASHCARDS
      ? `${doc.title} — Flashcards`
      : `${doc.title} — Practice Questions`;

  const pendingGen = await prisma.noteGeneration.create({
    data: {
      userId,
      documentId: doc.id,
      type,
      title: defaultTitle.slice(0, 140),
      status: NOTE_GENERATION_STATUS.GENERATING,
      settings,
      model,
    },
  });

  try {
    let result;
    if (type === NOTE_GENERATION_TYPES.SUMMARY) {
      const length = Object.values(SUMMARY_LENGTHS).includes(settings.length)
        ? settings.length
        : SUMMARY_LENGTHS.MEDIUM;
      result = await generateSummaryFromChunks({
        documentTitle: doc.title,
        chunks: doc.chunks,
        pageCount: doc.pageCount,
        length,
        clientOverride,
      });
    } else if (type === NOTE_GENERATION_TYPES.REVISION) {
      const depth = Object.values(REVISION_DEPTHS).includes(settings.depth)
        ? settings.depth
        : REVISION_DEPTHS.STANDARD;
      result = await generateRevisionFromChunks({
        documentTitle: doc.title,
        chunks: doc.chunks,
        pageCount: doc.pageCount,
        depth,
        clientOverride,
      });
    } else if (type === NOTE_GENERATION_TYPES.FLASHCARDS) {
      const count = Math.min(30, Math.max(3, Number(settings.count) || 10));
      const difficulty = Object.values(FLASHCARD_DIFFICULTIES).includes(
        settings.difficulty
      )
        ? settings.difficulty
        : FLASHCARD_DIFFICULTIES.MIXED;
      const topic = typeof settings.topic === "string" ? settings.topic.trim().slice(0, 120) : "";
      result = await generateFlashcardsFromChunks({
        documentTitle: doc.title,
        chunks: doc.chunks,
        pageCount: doc.pageCount,
        count,
        difficulty,
        topic,
        clientOverride,
      });
    } else if (type === NOTE_GENERATION_TYPES.QUESTIONS) {
      const questionType = Object.values(QUESTION_TYPES).includes(
        settings.questionType
      )
        ? settings.questionType
        : QUESTION_TYPES.MCQ;
      const count = Math.min(25, Math.max(2, Number(settings.count) || 8));
      const difficulty = Object.values(FLASHCARD_DIFFICULTIES).includes(
        settings.difficulty
      )
        ? settings.difficulty
        : FLASHCARD_DIFFICULTIES.MIXED;
      const topic = typeof settings.topic === "string" ? settings.topic.trim().slice(0, 120) : "";
      result = await generateQuestionsFromChunks({
        documentTitle: doc.title,
        chunks: doc.chunks,
        pageCount: doc.pageCount,
        questionType,
        count,
        difficulty,
        topic,
        clientOverride,
      });
    } else {
      throw new AppHttpError("Unsupported generation type.", 400);
    }

    const finalTitle =
      (result.content?.title && String(result.content.title).trim()) ||
      defaultTitle;
    const sourceReferences = deriveSourceReferencesFromContent(
      result.content,
      doc.chunks
    );

    const saved = await runDbTransaction(async (tx) => {
      if (
        type === NOTE_GENERATION_TYPES.FLASHCARDS &&
        Array.isArray(result.content?.cards)
      ) {
        await tx.flashcard.createMany({
          data: result.content.cards.map((card, idx) => ({
            generationId: pendingGen.id,
            cardIndex: idx,
            front: card.front,
            back: card.back,
            difficulty: card.difficulty,
            sourcePage: card.sourcePage ?? null,
          })),
        });
      }

      return tx.noteGeneration.update({
        where: { id: pendingGen.id },
        data: {
          title: finalTitle.slice(0, 140),
          status: NOTE_GENERATION_STATUS.READY,
          generatedContent: result.content,
          sourceReferences,
          model: result.model || model,
          inputTokens: result.inputTokens ?? null,
          outputTokens: result.outputTokens ?? null,
          providerRequestId: result.providerRequestId ?? null,
          errorMessage: null,
        },
        include: {
          document: { select: { id: true, title: true, subjectId: true } },
          flashcards: { orderBy: { cardIndex: "asc" } },
          attempts: { orderBy: { completedAt: "desc" }, take: 10 },
        },
      });
    });

    return serializeNoteGeneration(saved);
  } catch (err) {
    const nextStatus = err?.isRateLimited
      ? NOTE_GENERATION_STATUS.RATE_LIMITED
      : NOTE_GENERATION_STATUS.FAILED;

    await prisma.noteGeneration.update({
      where: { id: pendingGen.id },
      data: {
        status: nextStatus,
        errorMessage: String(err?.message || "Generation failed.").slice(0, 500),
      },
    });

    throw err;
  }
}
