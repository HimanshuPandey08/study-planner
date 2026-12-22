-- CreateEnum
CREATE TYPE "NoteFileType" AS ENUM ('PDF', 'DOCX', 'TXT');

-- CreateEnum
CREATE TYPE "NoteProcessingStatus" AS ENUM ('UPLOADING', 'PROCESSING', 'READY', 'FAILED');

-- CreateEnum
CREATE TYPE "NoteGenerationType" AS ENUM ('SUMMARY', 'REVISION', 'FLASHCARDS', 'QUESTIONS');

-- CreateEnum
CREATE TYPE "NoteGenerationStatus" AS ENUM ('GENERATING', 'READY', 'FAILED', 'RATE_LIMITED');

-- CreateEnum
CREATE TYPE "FlashcardDifficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD', 'MIXED');

-- CreateEnum
CREATE TYPE "FlashcardReviewStatus" AS ENUM ('UNREVIEWED', 'KNOWN', 'NEEDS_REVISION');

-- CreateTable
CREATE TABLE "NoteDocument" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subjectId" TEXT,
    "title" TEXT NOT NULL,
    "originalFileName" TEXT NOT NULL,
    "fileType" "NoteFileType" NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "storageProvider" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "pageCount" INTEGER,
    "wordCount" INTEGER,
    "charCount" INTEGER,
    "chunkCount" INTEGER NOT NULL DEFAULT 0,
    "processingStatus" "NoteProcessingStatus" NOT NULL DEFAULT 'UPLOADING',
    "processingError" TEXT,
    "isScannedPdf" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NoteDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NoteChunk" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "charCount" INTEGER NOT NULL,
    "pageStart" INTEGER,
    "pageEnd" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NoteChunk_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NoteGeneration" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "type" "NoteGenerationType" NOT NULL,
    "title" TEXT NOT NULL,
    "status" "NoteGenerationStatus" NOT NULL DEFAULT 'GENERATING',
    "settings" JSONB,
    "generatedContent" JSONB,
    "editedContent" JSONB,
    "sourceReferences" JSONB,
    "model" TEXT NOT NULL,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,
    "providerRequestId" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NoteGeneration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Flashcard" (
    "id" TEXT NOT NULL,
    "generationId" TEXT NOT NULL,
    "cardIndex" INTEGER NOT NULL DEFAULT 0,
    "front" TEXT NOT NULL,
    "back" TEXT NOT NULL,
    "difficulty" "FlashcardDifficulty" NOT NULL DEFAULT 'MEDIUM',
    "sourcePage" INTEGER,
    "reviewStatus" "FlashcardReviewStatus" NOT NULL DEFAULT 'UNREVIEWED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Flashcard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "generationId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "totalQuestions" INTEGER NOT NULL,
    "accuracy" INTEGER NOT NULL,
    "answers" JSONB NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PracticeAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "NoteDocument_storageKey_key" ON "NoteDocument"("storageKey");

-- CreateIndex
CREATE INDEX "NoteDocument_userId_createdAt_idx" ON "NoteDocument"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "NoteDocument_userId_subjectId_idx" ON "NoteDocument"("userId", "subjectId");

-- CreateIndex
CREATE INDEX "NoteDocument_userId_processingStatus_idx" ON "NoteDocument"("userId", "processingStatus");

-- CreateIndex
CREATE INDEX "NoteChunk_documentId_chunkIndex_idx" ON "NoteChunk"("documentId", "chunkIndex");

-- CreateUniqueIndex
CREATE UNIQUE INDEX "NoteChunk_documentId_chunkIndex_key" ON "NoteChunk"("documentId", "chunkIndex");

-- CreateIndex
CREATE INDEX "NoteGeneration_userId_createdAt_idx" ON "NoteGeneration"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "NoteGeneration_documentId_type_idx" ON "NoteGeneration"("documentId", "type");

-- CreateIndex
CREATE INDEX "NoteGeneration_userId_type_status_idx" ON "NoteGeneration"("userId", "type", "status");

-- CreateIndex
CREATE INDEX "Flashcard_generationId_cardIndex_idx" ON "Flashcard"("generationId", "cardIndex");

-- CreateIndex
CREATE INDEX "Flashcard_generationId_reviewStatus_idx" ON "Flashcard"("generationId", "reviewStatus");

-- CreateIndex
CREATE INDEX "PracticeAttempt_userId_generationId_completedAt_idx" ON "PracticeAttempt"("userId", "generationId", "completedAt");

-- AddForeignKey
ALTER TABLE "NoteDocument" ADD CONSTRAINT "NoteDocument_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteDocument" ADD CONSTRAINT "NoteDocument_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteChunk" ADD CONSTRAINT "NoteChunk_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "NoteDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteGeneration" ADD CONSTRAINT "NoteGeneration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteGeneration" ADD CONSTRAINT "NoteGeneration_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "NoteDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Flashcard" ADD CONSTRAINT "Flashcard_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "NoteGeneration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeAttempt" ADD CONSTRAINT "PracticeAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeAttempt" ADD CONSTRAINT "PracticeAttempt_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "NoteGeneration"("id") ON DELETE CASCADE ON UPDATE CASCADE;
