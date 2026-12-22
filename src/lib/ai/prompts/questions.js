import "server-only";
import { Type } from "@google/genai";
import { QUESTION_TYPES } from "../../notes/note-utils.js";

export function getQuestionsResponseSchema(questionType = QUESTION_TYPES.MCQ) {
  if (questionType === QUESTION_TYPES.MCQ) {
    return {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        questions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctOptionIndex: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
              difficulty: { type: Type.STRING },
              sourcePage: { type: Type.INTEGER },
            },
            required: [
              "question",
              "options",
              "correctOptionIndex",
              "explanation",
              "difficulty",
            ],
          },
        },
        missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ["title", "questions"],
    };
  }

  if (questionType === QUESTION_TYPES.SHORT_ANSWER) {
    return {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        questions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              expectedAnswer: { type: Type.STRING },
              keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              explanation: { type: Type.STRING },
              difficulty: { type: Type.STRING },
              sourcePage: { type: Type.INTEGER },
            },
            required: [
              "question",
              "expectedAnswer",
              "keyPoints",
              "explanation",
              "difficulty",
            ],
          },
        },
        missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ["title", "questions"],
    };
  }

  return {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            modelAnswer: { type: Type.STRING },
            keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
            difficulty: { type: Type.STRING },
            sourcePage: { type: Type.INTEGER },
          },
          required: ["question", "modelAnswer", "keyPoints", "difficulty"],
        },
      },
      missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: ["title", "questions"],
  };
}

export function buildQuestionsPrompt({
  questionType = QUESTION_TYPES.MCQ,
  count = 8,
  difficulty = "MIXED",
  topic = "",
}) {
  const diffGuidance =
    difficulty === "MIXED"
      ? "Mix EASY, MEDIUM, and HARD questions (label each difficulty strictly as EASY, MEDIUM, or HARD)."
      : `Set every question's difficulty to "${difficulty}".`;

  const typeGuidance =
    questionType === QUESTION_TYPES.MCQ
      ? "Generate multiple-choice questions (MCQs). Each MUST have exactly 4 distinct options and exactly ONE unambiguously correct option indicated by zero-based correctOptionIndex (0, 1, 2, or 3), plus a concise source-grounded explanation."
      : questionType === QUESTION_TYPES.SHORT_ANSWER
      ? "Generate concise short-answer exam questions with an expectedAnswer, 2-5 important keyPoints, and a brief explanation grounded in the document."
      : "Generate structured long-answer exam questions with a comprehensive modelAnswer and 4-7 expected keyPoints grounded in the document.";

  return [
    `Generate ${count} ${questionType.replace("_", " ")} practice questions strictly from the uploaded study material.`,
    typeGuidance,
    diffGuidance,
    topic?.trim()
      ? `Focus on topic: "${topic.trim()}". Note in missingInformation if absent.`
      : "Distribute questions cleanly across key concepts in the document.",
    "Include integer sourcePage wherever page markers exist.",
  ].join("\n");
}
