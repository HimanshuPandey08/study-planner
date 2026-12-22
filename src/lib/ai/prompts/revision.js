import "server-only";
import { Type } from "@google/genai";
import { REVISION_DEPTHS } from "../../notes/note-utils.js";

export const REVISION_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    overview: { type: Type.STRING },
    topics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          heading: { type: Type.STRING },
          subtopics: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                subheading: { type: Type.STRING },
                points: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["subheading", "points"],
            },
          },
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
          keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          formulas: { type: Type.ARRAY, items: { type: Type.STRING } },
          examples: { type: Type.ARRAY, items: { type: Type.STRING } },
          comparisons: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                headers: { type: Type.ARRAY, items: { type: Type.STRING } },
                rows: {
                  type: Type.ARRAY,
                  items: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
              },
              required: ["title", "headers", "rows"],
            },
          },
          pageRefs: { type: Type.ARRAY, items: { type: Type.INTEGER } },
        },
        required: ["heading"],
      },
    },
    shortAnswerPrep: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          prompt: { type: Type.STRING },
          answerPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["prompt", "answerPoints"],
      },
    },
    longAnswerPrep: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          prompt: { type: Type.STRING },
          outlinePoints: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["prompt", "outlinePoints"],
      },
    },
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
  required: ["title", "topics"],
};

export function buildRevisionPrompt(depth = REVISION_DEPTHS.STANDARD) {
  const depthText =
    depth === REVISION_DEPTHS.QUICK
      ? "Produce QUICK REVISION notes optimized for fast pre-exam review: crisp topic headings, core definitions, formulas, and rapid key bullet points."
      : depth === REVISION_DEPTHS.DETAILED
      ? "Produce DETAILED REVISION notes covering all topics, subtopics, definitions, classifications, comparisons/differences tables, formulas, examples, and short/long-answer preparation outlines."
      : "Produce STANDARD REVISION notes with clear topic headings, subtopics, key points, definitions, comparisons where helpful, formulas, examples, and short/long-answer preparation points.";

  return [
    depthText,
    "Stay 100% faithful to the source document. Do NOT claim any topic is guaranteed to appear on an exam.",
    "Preserve exact technical terms and integer page references.",
  ].join("\n");
}
