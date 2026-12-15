-- CreateTable
CREATE TABLE "RestDay" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RestDay_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RestDay_userId_idx" ON "RestDay"("userId");

-- CreateIndex
CREATE INDEX "RestDay_userId_startDate_endDate_idx" ON "RestDay"("userId", "startDate", "endDate");

-- AddForeignKey
ALTER TABLE "RestDay" ADD CONSTRAINT "RestDay_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
