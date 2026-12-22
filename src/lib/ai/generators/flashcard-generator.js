import "server-only";
import { FLASHCARD_DIFFICULTIES } from "../../notes/note-utils.js";
import {
  FLASHCARDS_RESPONSE_SCHEMA,
  buildFlashcardsPrompt,
} from "../prompts/flashcards.js";
import { validateFlashcardsOutput } from "../validators/ai-output-validator.js";
import { runChunkedGroundedGeneration } from "./chunk-synthesis.js";

export async function generateFlashcardsFromChunks({
  documentTitle,
  chunks,
  pageCount = null,
  count = 10,
  difficulty = FLASHCARD_DIFFICULTIES.MIXED,
  topic = "",
  clientOverride = null,
}) {
  const safeCount = Math.min(30, Math.max(3, Number(count) || 10));
  return runChunkedGroundedGeneration({
    documentTitle,
    chunks,
    instruction: buildFlashcardsPrompt({
      count: safeCount,
      difficulty,
      topic,
    }),
    responseSchema: FLASHCARDS_RESPONSE_SCHEMA,
    validateOutput: (raw, opts) =>
      validateFlashcardsOutput(raw, { ...opts, maxCards: safeCount }),
    maxPage: pageCount,
    temperature: 0.25,
    maxOutputTokens: 5120,
    clientOverride,
  });
}
