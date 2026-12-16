-- CreateEnum
CREATE TYPE "QuickTaskCategory" AS ENUM ('PERSONAL', 'CALLS', 'SHOPPING', 'ERRANDS', 'FINANCE', 'OTHER');

-- CreateEnum
CREATE TYPE "QuickTaskStatus" AS ENUM ('PENDING', 'COMPLETED');

-- CreateTable
CREATE TABLE "QuickTask" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "dueDate" DATE,
    "priority" "TaskPriority" NOT NULL DEFAULT 'MEDIUM',
    "category" "QuickTaskCategory" NOT NULL DEFAULT 'PERSONAL',
    "status" "QuickTaskStatus" NOT NULL DEFAULT 'PENDING',
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuickTask_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "QuickTask_userId_idx" ON "QuickTask"("userId");

-- CreateIndex
CREATE INDEX "QuickTask_userId_status_dueDate_idx" ON "QuickTask"("userId", "status", "dueDate");

-- CreateIndex
CREATE INDEX "QuickTask_userId_category_idx" ON "QuickTask"("userId", "category");

-- AddForeignKey
ALTER TABLE "QuickTask" ADD CONSTRAINT "QuickTask_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
