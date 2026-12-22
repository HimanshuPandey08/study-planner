import "server-only";
import { Type } from "@google/genai";
import {
  MAX_CHUNKS_PER_MAP_REDUCE,
  MAX_SINGLE_PASS_CHARS,
} from "../ai-config.js";
import {
  buildGroundedDocumentPrompt,
  generateStructuredJson,
} from "../gemini.js";
import { extractJsonSafely } from "../validators/ai-output-validator.js";

const CHUNK_DIGEST_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
    definitions: { type: Type.ARRAY, items: { type: Type.STRING } },
    formulas: { type: Type.ARRAY, items: { type: Type.STRING } },
    examples: { type: Type.ARRAY, items: { type: Type.STRING } },
    pageRange: { type: Type.STRING },
  },
  required: ["keyPoints"],
};

function selectRepresentativeChunks(chunks, maxCount = MAX_CHUNKS_PER_MAP_REDUCE) {
  if (chunks.length <= maxCount) return chunks;
  const step = chunks.length / maxCount;
  const picked = [];
  for (let i = 0; i < maxCount; i += 1) {
    picked.push(chunks[Math.floor(i * step)]);
  }
  return picked;
}

function batchChunksByChars(chunks, maxCharsPerBatch = 11000) {
  const batches = [];
  let current = [];
  let charSum = 0;

  for (const chunk of chunks) {
    const len = chunk.content?.length || 0;
    if (current.length > 0 && charSum + len > maxCharsPerBatch) {
      batches.push(current);
      current = [chunk];
      charSum = len;
    } else {
      current.push(chunk);
      charSum += len;
    }
  }
  if (current.length > 0) batches.push(current);
  return batches;
}

/**
 * Prepares grounded prompt chunks for Gemini: passes full chunks for small/medium docs
 * or performs chunk-level digest synthesis for large docs before final structured generation.
 */
export async function runChunkedGroundedGeneration({
  documentTitle,
  chunks,
  instruction,
  responseSchema,
  validateOutput,
  maxPage = null,
  temperature = 0.2,
  maxOutputTokens = 8192,
  clientOverride = null,
}) {
  const totalChars = chunks.reduce((sum, c) => sum + (c.charCount || c.content?.length || 0), 0);

  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let targetChunks = chunks;

  if (totalChars > MAX_SINGLE_PASS_CHARS) {
    const boundedChunks = selectRepresentativeChunks(chunks);
    const batches = batchChunksByChars(boundedChunks);
    const syntheticChunks = [];

    for (let i = 0; i < batches.length; i += 1) {
      const batch = batches[i];
      const pages = batch
        .flatMap((c) => [c.pageStart, c.pageEnd])
        .filter((p) => Number.isInteger(p));
      const pStart = pages.length > 0 ? Math.min(...pages) : null;
      const pEnd = pages.length > 0 ? Math.max(...pages) : null;

      const digestRes = await generateStructuredJson({
        prompt: buildGroundedDocumentPrompt({
          documentTitle,
          chunks: batch,
          instruction:
            "Extract a compact, source-grounded study digest of this section's key concepts, definitions, formulas, and examples, preserving technical terms and page references.",
        }),
        responseSchema: CHUNK_DIGEST_SCHEMA,
        temperature: 0.15,
        maxOutputTokens: 2048,
        clientOverride,
      });

      totalInputTokens += digestRes.inputTokens || 0;
      totalOutputTokens += digestRes.outputTokens || 0;

      const parsed = extractJsonSafely(digestRes.rawText);
      const digestLines = [
        ...(Array.isArray(parsed.keyPoints)
          ? parsed.keyPoints.map((x) => `- ${x}`)
          : []),
        ...(Array.isArray(parsed.definitions) && parsed.definitions.length > 0
          ? ["Definitions:", ...parsed.definitions.map((d) => `* ${d}`)]
          : []),
        ...(Array.isArray(parsed.formulas) && parsed.formulas.length > 0
          ? ["Formulas:", ...parsed.formulas.map((f) => `* ${f}`)]
          : []),
        ...(Array.isArray(parsed.examples) && parsed.examples.length > 0
          ? ["Examples:", ...parsed.examples.map((e) => `* ${e}`)]
          : []),
      ].join("\n");

      if (digestLines.trim()) {
        syntheticChunks.push({
          chunkIndex: i,
          pageStart: pStart,
          pageEnd: pEnd,
          content: digestLines,
          charCount: digestLines.length,
        });
      }
    }

    if (syntheticChunks.length > 0) {
      targetChunks = syntheticChunks;
    }
  }

  const finalRes = await generateStructuredJson({
    prompt: buildGroundedDocumentPrompt({
      documentTitle,
      chunks: targetChunks,
      instruction,
    }),
    responseSchema,
    temperature,
    maxOutputTokens,
    clientOverride,
  });

  totalInputTokens += finalRes.inputTokens || 0;
  totalOutputTokens += finalRes.outputTokens || 0;

  const validated = validateOutput(finalRes.rawText, { maxPage });

  return {
    content: validated,
    model: finalRes.model,
    inputTokens: totalInputTokens || finalRes.inputTokens,
    outputTokens: totalOutputTokens || finalRes.outputTokens,
    providerRequestId: finalRes.providerRequestId,
  };
}
