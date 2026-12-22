import "server-only";
import { SUMMARY_LENGTHS } from "../../notes/note-utils.js";
import {
  SUMMARY_RESPONSE_SCHEMA,
  buildSummaryPrompt,
} from "../prompts/summary.js";
import { validateSummaryOutput } from "../validators/ai-output-validator.js";
import { runChunkedGroundedGeneration } from "./chunk-synthesis.js";

export async function generateSummaryFromChunks({
  documentTitle,
  chunks,
  pageCount = null,
  length = SUMMARY_LENGTHS.MEDIUM,
  clientOverride = null,
}) {
  return runChunkedGroundedGeneration({
    documentTitle,
    chunks,
    instruction: buildSummaryPrompt(length),
    responseSchema: SUMMARY_RESPONSE_SCHEMA,
    validateOutput: validateSummaryOutput,
    maxPage: pageCount,
    temperature: 0.2,
    maxOutputTokens: length === SUMMARY_LENGTHS.DETAILED ? 8192 : 4096,
    clientOverride,
  });
}
