import "server-only";
import { Type } from "@google/genai";
import { SUMMARY_LENGTHS } from "../../notes/note-utils.js";

export const SUMMARY_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    overview: { type: Type.STRING },
    sections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          heading: { type: Type.STRING },
          paragraphs: { type: Type.ARRAY, items: { type: Type.STRING } },
          bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
          definitions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                definition: { type: Type.STRING },
              },
              required: ["term", "definition"],
            },
          },
          formulas: { type: Type.ARRAY, items: { type: Type.STRING } },
          examples: { type: Type.ARRAY, items: { type: Type.STRING } },
          pageRefs: { type: Type.ARRAY, items: { type: Type.INTEGER } },
        },
        required: ["heading"],
      },
    },
    keyTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
    missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
    sourceReferences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          page: { type: Type.INTEGER },
          label: { type: Type.STRING },
        },
      },
    },
  },
  required: ["title", "overview", "sections", "keyTakeaways"],
};

export function buildSummaryPrompt(length = SUMMARY_LENGTHS.MEDIUM) {
  const guidance =
    length === SUMMARY_LENGTHS.SHORT
      ? "Create a concise SHORT summary (2-4 compact sections, 3-5 key takeaways) capturing the most essential core ideas."
      : length === SUMMARY_LENGTHS.DETAILED
      ? "Create a comprehensive DETAILED summary (5-8 thorough sections covering main concepts, important definitions, key facts, formulas, examples, and 6-10 main takeaways)."
      : "Create a balanced MEDIUM summary (3-6 well-structured sections covering overview, main concepts, definitions, formulas/examples if present, and 4-7 takeaways).";

  return [
    guidance,
    "Only include formulas, definitions, or examples when they genuinely exist in the document — do not force empty or invented sections.",
    "Cite integer page numbers in pageRefs and sourceReferences wherever page markers are present.",
  ].join("\n");
}
