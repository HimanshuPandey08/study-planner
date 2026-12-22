import "server-only";
import { Type } from "@google/genai";
import { QUESTION_TYPES } from "../../notes/note-utils.js";
import {
  buildQuestionsPrompt,
  getQuestionsResponseSchema,
} from "../prompts/questions.js";
import {
  extractJsonSafely,
  validateQuestionsOutput,
} from "../validators/ai-output-validator.js";
import {
  buildGroundedDocumentPrompt,
  generateStructuredJson,
} from "../gemini.js";
import { runChunkedGroundedGeneration } from "./chunk-synthesis.js";

export async function generateQuestionsFromChunks({
  documentTitle,
  chunks,
  pageCount = null,
  questionType = QUESTION_TYPES.MCQ,
  count = 8,
  difficulty = "MIXED",
  topic = "",
  clientOverride = null,
}) {
  const safeCount = Math.min(25, Math.max(2, Number(count) || 8));
  return runChunkedGroundedGeneration({
    documentTitle,
    chunks,
    instruction: buildQuestionsPrompt({
      questionType,
      count: safeCount,
      difficulty,
      topic,
    }),
    responseSchema: getQuestionsResponseSchema(questionType),
    validateOutput: (raw, opts) =>
      validateQuestionsOutput(raw, {
        ...opts,
        questionType,
        maxQuestions: safeCount,
      }),
    maxPage: pageCount,
    temperature: 0.25,
    maxOutputTokens: 6144,
    clientOverride,
  });
}

const FEEDBACK_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
    missingPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
    suggestion: { type: Type.STRING },
  },
  required: ["strengths", "missingPoints", "suggestion"],
};

export async function evaluateSubjectiveAnswer({
  question,
  expectedAnswer,
  keyPoints = [],
  userAnswer,
  chunks = [],
  clientOverride = null,
}) {
  const res = await generateStructuredJson({
    prompt: buildGroundedDocumentPrompt({
      documentTitle: "Subjective Practice Review",
      chunks: chunks.slice(0, 4),
      instruction: [
        "Provide qualitative, constructive study feedback on the student's subjective response.",
        "Do NOT assign a numeric score or pretend subjective grading is exact.",
        `Question: ${question}`,
        `Reference Answer: ${expectedAnswer}`,
        `Expected Key Points: ${keyPoints.join("; ")}`,
        `Student Response: ${userAnswer}`,
      ].join("\n"),
    }),
    responseSchema: FEEDBACK_SCHEMA,
    temperature: 0.2,
    maxOutputTokens: 1024,
    clientOverride,
  });

  const parsed = extractJsonSafely(res.rawText);
  return {
    feedback: {
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 5) : [],
      missingPoints: Array.isArray(parsed.missingPoints)
        ? parsed.missingPoints.slice(0, 6)
        : [],
      suggestion:
        typeof parsed.suggestion === "string"
          ? parsed.suggestion.trim().slice(0, 800)
          : "Compare your explanation against the expected key points above.",
    },
    model: res.model,
    inputTokens: res.inputTokens,
    outputTokens: res.outputTokens,
  };
}
