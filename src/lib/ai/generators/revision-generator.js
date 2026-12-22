import "server-only";
import { REVISION_DEPTHS } from "../../notes/note-utils.js";
import {
  REVISION_RESPONSE_SCHEMA,
  buildRevisionPrompt,
} from "../prompts/revision.js";
import { validateRevisionOutput } from "../validators/ai-output-validator.js";
import { runChunkedGroundedGeneration } from "./chunk-synthesis.js";

export async function generateRevisionFromChunks({
  documentTitle,
  chunks,
  pageCount = null,
  depth = REVISION_DEPTHS.STANDARD,
  clientOverride = null,
}) {
  return runChunkedGroundedGeneration({
    documentTitle,
    chunks,
    instruction: buildRevisionPrompt(depth),
    responseSchema: REVISION_RESPONSE_SCHEMA,
    validateOutput: validateRevisionOutput,
    maxPage: pageCount,
    temperature: 0.2,
    maxOutputTokens: depth === REVISION_DEPTHS.DETAILED ? 8192 : 5120,
    clientOverride,
  });
}
