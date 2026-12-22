import "server-only";
import prisma from "@/lib/prisma";
import {
  NOTE_PROCESSING_STATUS,
  chunkDocumentPages,
} from "@/lib/notes/note-utils";
import {
  DocumentExtractionError,
  extractDocumentText,
} from "@/lib/notes/extractor";
import {
  getStorageDiagnostics,
  readPrivateNoteFile,
} from "@/lib/storage/note-storage";
import { getAiDiagnostics } from "@/lib/ai/ai-config";
import {
  AppHttpError,
  runDbTransaction,
  withTransientDbRetry,
} from "@/lib/server/study-service";

export function serializeNoteDocument(doc) {
  return {
    id: doc.id,
    subjectId: doc.subjectId ?? null,
    title: doc.title,
    originalFileName: doc.originalFileName,
    fileType: doc.fileType,
    mimeType: doc.mimeType,
    fileSize: doc.fileSize,
    storageProvider: doc.storageProvider,
    pageCount: doc.pageCount ?? null,
    wordCount: doc.wordCount ?? null,
    charCount: doc.charCount ?? null,
    chunkCount: doc.chunkCount ?? 0,
    processingStatus: doc.processingStatus,
    processingError: doc.processingError ?? null,
    isScannedPdf: Boolean(doc.isScannedPdf),
    generationCount:
      doc._count?.generations ??
      (Array.isArray(doc.generations) ? doc.generations.length : 0),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function serializeFlashcard(card) {
  return {
    id: card.id,
    generationId: card.generationId,
    cardIndex: card.cardIndex,
    front: card.front,
    back: card.back,
    difficulty: card.difficulty,
    sourcePage: card.sourcePage ?? null,
    reviewStatus: card.reviewStatus,
    createdAt: card.createdAt.toISOString(),
    updatedAt: card.updatedAt.toISOString(),
  };
}

export function serializePracticeAttempt(attempt) {
  return {
    id: attempt.id,
    generationId: attempt.generationId,
    score: attempt.score,
    totalQuestions: attempt.totalQuestions,
    accuracy: attempt.accuracy,
    answers: attempt.answers,
    completedAt: attempt.completedAt.toISOString(),
    createdAt: attempt.createdAt.toISOString(),
  };
}

export function serializeNoteGeneration(gen, options = {}) {
  const includeContent = options.includeContent !== false;
  return {
    id: gen.id,
    documentId: gen.documentId,
    documentTitle: gen.document?.title ?? undefined,
    documentSubjectId: gen.document?.subjectId ?? null,
    type: gen.type,
    title: gen.title,
    status: gen.status,
    settings: gen.settings ?? null,
    ...(includeContent
      ? {
          generatedContent: gen.generatedContent ?? null,
          editedContent: gen.editedContent ?? null,
        }
      : {}),
    hasUserEdits: Boolean(gen.editedContent),
    sourceReferences: gen.sourceReferences ?? [],
    model: gen.model,
    inputTokens: gen.inputTokens ?? null,
    outputTokens: gen.outputTokens ?? null,
    providerRequestId: gen.providerRequestId ?? null,
    errorMessage: gen.errorMessage ?? null,
    flashcardCount:
      gen._count?.flashcards ??
      (Array.isArray(gen.flashcards) ? gen.flashcards.length : undefined),
    attemptCount:
      gen._count?.attempts ??
      (Array.isArray(gen.attempts) ? gen.attempts.length : undefined),
    ...(Array.isArray(gen.flashcards)
      ? { flashcards: gen.flashcards.map(serializeFlashcard) }
      : {}),
    ...(Array.isArray(gen.attempts)
      ? { attempts: gen.attempts.map(serializePracticeAttempt) }
      : {}),
    createdAt: gen.createdAt.toISOString(),
    updatedAt: gen.updatedAt.toISOString(),
  };
}

export async function getNotesLibraryData(userId) {
  return withTransientDbRetry(async () => {
    const [documents, totalResources, totalFlashcards, totalPracticeSessions] =
      await Promise.all([
        prisma.noteDocument.findMany({
          where: { userId },
          include: {
            _count: {
              select: { generations: { where: { status: "READY" } } },
            },
          },
          orderBy: [{ createdAt: "desc" }],
        }),
        prisma.noteGeneration.count({
          where: { userId, status: "READY" },
        }),
        prisma.flashcard.count({
          where: { generation: { userId } },
        }),
        prisma.practiceAttempt.count({
          where: { userId },
        }),
      ]);

    return {
      documents: documents.map(serializeNoteDocument),
      stats: {
        totalDocuments: documents.length,
        totalResources,
        totalFlashcards,
        totalPracticeSessions,
      },
      diagnostics: {
        storage: getStorageDiagnostics(),
        ai: getAiDiagnostics(),
      },
    };
  });
}

export async function getOwnedNoteDocument(documentId, userId, options = {}) {
  const doc = await withTransientDbRetry(() =>
    prisma.noteDocument.findFirst({
      where: { id: documentId, userId },
      include: {
        _count: { select: { generations: { where: { status: "READY" } } } },
        ...(options.includeChunks
          ? {
              chunks: {
                orderBy: { chunkIndex: "asc" },
              },
            }
          : {}),
        ...(options.includeGenerations
          ? {
              generations: {
                include: {
                  _count: { select: { flashcards: true, attempts: true } },
                },
                orderBy: { createdAt: "desc" },
              },
            }
          : {}),
      },
    })
  );

  if (!doc) {
    throw new AppHttpError("Note document not found.", 404);
  }
  return doc;
}

/**
 * Extracts, normalizes, and chunks a stored note document into NoteChunk records.
 */
export async function processNoteDocument(
  documentId,
  userId,
  bufferOverride = null
) {
  const doc = await prisma.noteDocument.findFirst({
    where: { id: documentId, userId },
  });
  if (!doc) {
    throw new AppHttpError("Note document not found.", 404);
  }

  await prisma.noteDocument.update({
    where: { id: doc.id },
    data: {
      processingStatus: NOTE_PROCESSING_STATUS.PROCESSING,
      processingError: null,
      isScannedPdf: false,
    },
  });

  try {
    const fileBuffer =
      bufferOverride ||
      (await readPrivateNoteFile({
        storageProvider: doc.storageProvider,
        storageKey: doc.storageKey,
      }));

    const extracted = await extractDocumentText(fileBuffer, doc.fileType);
    const chunks = chunkDocumentPages(extracted.pages);

    if (chunks.length === 0) {
      throw new DocumentExtractionError(
        "No usable text chunks could be created from this document."
      );
    }

    const updated = await runDbTransaction(async (tx) => {
      await tx.noteChunk.deleteMany({
        where: { documentId: doc.id },
      });

      await tx.noteChunk.createMany({
        data: chunks.map((chunk) => ({
          documentId: doc.id,
          chunkIndex: chunk.chunkIndex,
          content: chunk.content,
          charCount: chunk.charCount,
          pageStart: chunk.pageStart,
          pageEnd: chunk.pageEnd,
        })),
      });

      return tx.noteDocument.update({
        where: { id: doc.id },
        data: {
          pageCount: extracted.pageCount,
          wordCount: extracted.wordCount,
          charCount: extracted.charCount,
          chunkCount: chunks.length,
          processingStatus: NOTE_PROCESSING_STATUS.READY,
          processingError: null,
          isScannedPdf: false,
        },
        include: {
          _count: { select: { generations: { where: { status: "READY" } } } },
        },
      });
    });

    return serializeNoteDocument(updated);
  } catch (err) {
    const isScannedPdf = Boolean(err?.isScannedPdf);
    const errorMessage =
      err?.message || "Document text extraction failed. Please check the file.";

    const failed = await prisma.noteDocument.update({
      where: { id: doc.id },
      data: {
        processingStatus: NOTE_PROCESSING_STATUS.FAILED,
        processingError: errorMessage.slice(0, 500),
        isScannedPdf,
      },
      include: {
        _count: { select: { generations: { where: { status: "READY" } } } },
      },
    });

    return serializeNoteDocument(failed);
  }
}
