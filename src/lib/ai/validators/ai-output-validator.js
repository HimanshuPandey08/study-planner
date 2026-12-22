import {
  FLASHCARD_DIFFICULTIES,
  NOTE_GENERATION_TYPES,
  QUESTION_TYPES,
} from "../../notes/note-utils.js";

export class AiOutputValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "AiOutputValidationError";
    this.statusCode = 502;
  }
}

export function extractJsonSafely(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) {
    throw new AiOutputValidationError("AI output is empty.");
  }

  let candidate = rawText.trim();
  const fenceMatch = candidate.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch) {
    candidate = fenceMatch[1].trim();
  }

  try {
    const parsed = JSON.parse(candidate);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new AiOutputValidationError("AI response must be a JSON object.");
    }
    return parsed;
  } catch (err) {
    if (err instanceof AiOutputValidationError) throw err;
    throw new AiOutputValidationError(
      "AI returned malformed or truncated JSON output."
    );
  }
}

function cleanString(value, maxLen = 4000) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function cleanStringList(arr, maxItems = 30, maxLen = 600) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const entry of arr) {
    const text = cleanString(entry, maxLen);
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length >= maxItems) break;
  }
  return out;
}

function normalizePageNumber(value, maxPage = null) {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  if (maxPage && num > maxPage) return null;
  return num;
}

function cleanPageRefs(arr, maxPage = null) {
  if (!Array.isArray(arr)) return [];
  const set = new Set();
  for (const entry of arr) {
    const p = normalizePageNumber(entry, maxPage);
    if (p !== null) set.add(p);
  }
  return Array.from(set).sort((a, b) => a - b);
}

function normalizeSourceReferences(arr, maxPage = null) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const item of arr) {
    if (!item || typeof item !== "object") continue;
    const page = normalizePageNumber(item.page ?? item.pageNumber, maxPage);
    const label = cleanString(item.label || item.topic || item.excerpt || "", 200);
    if (page === null && !label) continue;
    out.push({ page, label: label || (page ? `Page ${page}` : "Source") });
    if (out.length >= 25) break;
  }
  return out;
}

export function validateSummaryOutput(rawTextOrObj, { maxPage = null } = {}) {
  const data =
    typeof rawTextOrObj === "string"
      ? extractJsonSafely(rawTextOrObj)
      : rawTextOrObj;

  if (!data || typeof data !== "object") {
    throw new AiOutputValidationError("Invalid summary structure.");
  }

  const title = cleanString(data.title, 140) || "Study Summary";
  const overview = cleanString(data.overview, 3000);
  if (!overview) {
    throw new AiOutputValidationError("Summary output is missing an overview.");
  }

  const rawSections = Array.isArray(data.sections) ? data.sections : [];
  const sections = [];
  for (const sec of rawSections) {
    if (!sec || typeof sec !== "object") continue;
    const heading = cleanString(sec.heading, 160);
    const paragraphs = cleanStringList(sec.paragraphs, 10, 2000);
    const bullets = cleanStringList(sec.bullets, 20, 800);
    const formulas = cleanStringList(sec.formulas, 12, 400);
    const definitions = Array.isArray(sec.definitions)
      ? sec.definitions
          .map((d) => ({
            term: cleanString(d?.term, 140),
            definition: cleanString(d?.definition, 800),
          }))
          .filter((d) => d.term && d.definition)
      : [];
    const examples = cleanStringList(sec.examples, 10, 1000);
    const pageRefs = cleanPageRefs(sec.pageRefs, maxPage);

    if (
      !heading ||
      (paragraphs.length === 0 &&
        bullets.length === 0 &&
        formulas.length === 0 &&
        definitions.length === 0 &&
        examples.length === 0)
    ) {
      continue;
    }

    sections.push({
      heading,
      paragraphs,
      bullets,
      formulas,
      definitions,
      examples,
      pageRefs,
    });
  }

  if (sections.length === 0) {
    throw new AiOutputValidationError(
      "Summary output did not contain any valid sections."
    );
  }

  return {
    title,
    overview,
    sections,
    keyTakeaways: cleanStringList(data.keyTakeaways, 15, 600),
    missingInformation: cleanStringList(data.missingInformation, 10, 500),
    sourceReferences: normalizeSourceReferences(data.sourceReferences, maxPage),
  };
}

export function validateRevisionOutput(rawTextOrObj, { maxPage = null } = {}) {
  const data =
    typeof rawTextOrObj === "string"
      ? extractJsonSafely(rawTextOrObj)
      : rawTextOrObj;

  if (!data || typeof data !== "object") {
    throw new AiOutputValidationError("Invalid revision notes structure.");
  }

  const title = cleanString(data.title, 140) || "Revision Notes";
  const rawTopics = Array.isArray(data.topics) ? data.topics : [];
  const topics = [];

  for (const topic of rawTopics) {
    if (!topic || typeof topic !== "object") continue;
    const heading = cleanString(topic.heading, 180);
    if (!heading) continue;

    const subtopics = Array.isArray(topic.subtopics)
      ? topic.subtopics
          .map((st) => ({
            subheading: cleanString(st?.subheading, 160),
            points: cleanStringList(st?.points, 20, 800),
          }))
          .filter((st) => st.subheading && st.points.length > 0)
      : [];

    const definitions = Array.isArray(topic.definitions)
      ? topic.definitions
          .map((d) => ({
            term: cleanString(d?.term, 140),
            definition: cleanString(d?.definition, 800),
          }))
          .filter((d) => d.term && d.definition)
      : [];

    const keyPoints = cleanStringList(topic.keyPoints, 25, 800);
    const formulas = cleanStringList(topic.formulas, 15, 400);
    const examples = cleanStringList(topic.examples, 12, 1000);
    const comparisons = Array.isArray(topic.comparisons)
      ? topic.comparisons
          .map((cmp) => ({
            title: cleanString(cmp?.title, 140) || "Comparison",
            headers: cleanStringList(cmp?.headers, 6, 80),
            rows: Array.isArray(cmp?.rows)
              ? cmp.rows
                  .map((r) =>
                    Array.isArray(r)
                      ? r.map((cell) => cleanString(String(cell ?? ""), 300))
                      : []
                  )
                  .filter((r) => r.length > 0)
              : [],
          }))
          .filter((cmp) => cmp.headers.length >= 2 && cmp.rows.length > 0)
      : [];
    const pageRefs = cleanPageRefs(topic.pageRefs, maxPage);

    if (
      subtopics.length === 0 &&
      definitions.length === 0 &&
      keyPoints.length === 0 &&
      formulas.length === 0 &&
      examples.length === 0 &&
      comparisons.length === 0
    ) {
      continue;
    }

    topics.push({
      heading,
      subtopics,
      definitions,
      keyPoints,
      formulas,
      examples,
      comparisons,
      pageRefs,
    });
  }

  if (topics.length === 0) {
    throw new AiOutputValidationError(
      "Revision notes output did not contain any valid topics."
    );
  }

  const shortPrep = Array.isArray(data.shortAnswerPrep)
    ? data.shortAnswerPrep
        .map((q) => ({
          prompt: cleanString(q?.prompt, 400),
          answerPoints: cleanStringList(q?.answerPoints, 8, 400),
        }))
        .filter((q) => q.prompt && q.answerPoints.length > 0)
    : [];

  const longPrep = Array.isArray(data.longAnswerPrep)
    ? data.longAnswerPrep
        .map((q) => ({
          prompt: cleanString(q?.prompt, 500),
          outlinePoints: cleanStringList(q?.outlinePoints, 12, 500),
        }))
        .filter((q) => q.prompt && q.outlinePoints.length > 0)
    : [];

  return {
    title,
    overview: cleanString(data.overview, 2000),
    topics,
    shortAnswerPrep: shortPrep,
    longAnswerPrep: longPrep,
    missingInformation: cleanStringList(data.missingInformation, 10, 500),
    sourceReferences: normalizeSourceReferences(data.sourceReferences, maxPage),
  };
}

export function validateFlashcardsOutput(
  rawTextOrObj,
  { maxPage = null, maxCards = 30 } = {}
) {
  const data =
    typeof rawTextOrObj === "string"
      ? extractJsonSafely(rawTextOrObj)
      : rawTextOrObj;

  if (!data || !Array.isArray(data.cards)) {
    throw new AiOutputValidationError(
      "Flashcards response is missing the 'cards' array."
    );
  }

  const validDifficulties = new Set([
    FLASHCARD_DIFFICULTIES.EASY,
    FLASHCARD_DIFFICULTIES.MEDIUM,
    FLASHCARD_DIFFICULTIES.HARD,
  ]);
  const seenFronts = new Set();
  const cards = [];

  for (const card of data.cards) {
    if (!card || typeof card !== "object") continue;
    const front = cleanString(card.front, 500);
    const back = cleanString(card.back, 1200);
    if (!front || !back) continue;

    const dedupeKey = front.toLowerCase().replace(/\s+/g, " ");
    if (seenFronts.has(dedupeKey)) continue;
    seenFronts.add(dedupeKey);

    const diff = String(card.difficulty || "MEDIUM").toUpperCase();
    const difficulty = validDifficulties.has(diff) ? diff : "MEDIUM";
    const sourcePage = normalizePageNumber(card.sourcePage, maxPage);

    cards.push({
      cardIndex: cards.length,
      front,
      back,
      difficulty,
      sourcePage,
    });

    if (cards.length >= maxCards) break;
  }

  if (cards.length === 0) {
    throw new AiOutputValidationError(
      "AI did not produce any valid non-empty flashcards."
    );
  }

  return {
    title: cleanString(data.title, 140) || "Flashcard Deck",
    cards,
    missingInformation: cleanStringList(data.missingInformation, 10, 500),
  };
}

export function validateQuestionsOutput(
  rawTextOrObj,
  { questionType = QUESTION_TYPES.MCQ, maxPage = null, maxQuestions = 25 } = {}
) {
  const data =
    typeof rawTextOrObj === "string"
      ? extractJsonSafely(rawTextOrObj)
      : rawTextOrObj;

  if (!data || !Array.isArray(data.questions)) {
    throw new AiOutputValidationError(
      "Practice questions response is missing the 'questions' array."
    );
  }

  const validDifficulties = new Set(["EASY", "MEDIUM", "HARD"]);
  const seenQuestions = new Set();
  const questions = [];

  for (const item of data.questions) {
    if (!item || typeof item !== "object") continue;
    const prompt = cleanString(item.question || item.prompt, 800);
    if (!prompt) continue;

    const dedupeKey = prompt.toLowerCase().replace(/\s+/g, " ");
    if (seenQuestions.has(dedupeKey)) continue;

    const diff = String(item.difficulty || "MEDIUM").toUpperCase();
    const difficulty = validDifficulties.has(diff) ? diff : "MEDIUM";
    const sourcePage = normalizePageNumber(item.sourcePage, maxPage);
    const explanation = cleanString(item.explanation, 1000);

    if (questionType === QUESTION_TYPES.MCQ) {
      if (!Array.isArray(item.options) || item.options.length !== 4) continue;
      const options = item.options.map((opt) => cleanString(opt, 350));
      if (options.some((o) => !o)) continue;
      const distinctOpts = new Set(options.map((o) => o.toLowerCase()));
      if (distinctOpts.size !== 4) continue;

      const idx = Number(item.correctOptionIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx > 3) continue;

      seenQuestions.add(dedupeKey);
      questions.push({
        id: `q-${questions.length + 1}`,
        type: QUESTION_TYPES.MCQ,
        question: prompt,
        options,
        correctOptionIndex: idx,
        explanation: explanation || "Verified from the uploaded study document.",
        difficulty,
        sourcePage,
      });
    } else if (questionType === QUESTION_TYPES.SHORT_ANSWER) {
      const expectedAnswer = cleanString(item.expectedAnswer, 1200);
      const keyPoints = cleanStringList(item.keyPoints, 8, 400);
      if (!expectedAnswer || keyPoints.length === 0) continue;

      seenQuestions.add(dedupeKey);
      questions.push({
        id: `q-${questions.length + 1}`,
        type: QUESTION_TYPES.SHORT_ANSWER,
        question: prompt,
        expectedAnswer,
        keyPoints,
        explanation: explanation || "",
        difficulty,
        sourcePage,
      });
    } else if (questionType === QUESTION_TYPES.LONG_ANSWER) {
      const modelAnswer = cleanString(item.modelAnswer, 3000);
      const keyPoints = cleanStringList(item.keyPoints, 12, 500);
      if (!modelAnswer || keyPoints.length === 0) continue;

      seenQuestions.add(dedupeKey);
      questions.push({
        id: `q-${questions.length + 1}`,
        type: QUESTION_TYPES.LONG_ANSWER,
        question: prompt,
        modelAnswer,
        keyPoints,
        difficulty,
        sourcePage,
      });
    }

    if (questions.length >= maxQuestions) break;
  }

  if (questions.length === 0) {
    throw new AiOutputValidationError(
      `AI did not produce any valid ${questionType} questions.`
    );
  }

  return {
    title: cleanString(data.title, 140) || "Practice Questions",
    questionType,
    questions,
    missingInformation: cleanStringList(data.missingInformation, 10, 500),
  };
}

export function sanitizeEditedGenerationContent(editedContent, type) {
  if (editedContent === null) return null;
  if (type === NOTE_GENERATION_TYPES.SUMMARY) {
    return validateSummaryOutput(editedContent);
  }
  if (type === NOTE_GENERATION_TYPES.REVISION) {
    return validateRevisionOutput(editedContent);
  }
  throw new AiOutputValidationError(
    "Only Summary and Revision Notes support direct text editing."
  );
}
