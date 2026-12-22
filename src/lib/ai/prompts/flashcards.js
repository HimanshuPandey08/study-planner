import "server-only";
import { Type } from "@google/genai";
import { FLASHCARD_DIFFICULTIES } from "../../notes/note-utils.js";

export const FLASHCARDS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    cards: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          front: { type: Type.STRING },
          back: { type: Type.STRING },
          difficulty: { type: Type.STRING },
          sourcePage: { type: Type.INTEGER },
        },
        required: ["front", "back", "difficulty"],
      },
    },
    missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ["title", "cards"],
};

export function buildFlashcardsPrompt({
  count = 10,
  difficulty = FLASHCARD_DIFFICULTIES.MIXED,
  topic = "",
}) {
  const diffGuidance =
    difficulty === FLASHCARD_DIFFICULTIES.MIXED
      ? "Use a balanced mix of EASY, MEDIUM, and HARD difficulty values (label each card's difficulty strictly as EASY, MEDIUM, or HARD)."
      : `Set every card's difficulty to "${difficulty}" and calibrate question depth accordingly.`;

  return [
    `Generate ${count} high-quality active-recall flashcards strictly from the uploaded document.`,
    diffGuidance,
    topic?.trim()
      ? `Focus specifically on this topic from the document: "${topic.trim()}". If it is missing from the document, note that in missingInformation.`
      : "Cover the core concepts across the document evenly.",
    "Avoid verbatim sentence copying or duplicate questions; test genuine understanding, definitions, relationships, and problem-solving.",
    "Include sourcePage (integer) whenever page markers are available.",
  ].join("\n");
}
