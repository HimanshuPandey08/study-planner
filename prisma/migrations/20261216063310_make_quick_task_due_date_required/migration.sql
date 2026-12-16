-- Preserve all existing QuickTask records by deterministically backfilling any
-- legacy NULL dueDate values from their original UTC createdAt calendar date.
UPDATE "QuickTask"
SET "dueDate" = ("createdAt"::date)
WHERE "dueDate" IS NULL;

-- Enforce non-nullable dueDate once all records are guaranteed to have a date.
ALTER TABLE "QuickTask" ALTER COLUMN "dueDate" SET NOT NULL;
