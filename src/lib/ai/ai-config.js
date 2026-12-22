import "server-only";

export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
export const GEMINI_TIMEOUT_MS = 45000;
export const GEMINI_MAX_RETRIES = 2;
export const MAX_SINGLE_PASS_CHARS = 18000;
export const MAX_CHUNK_MAP_CHARS = 4500;
export const MAX_CHUNKS_PER_MAP_REDUCE = 20;

export function getGeminiModel() {
  const configured = (process.env.GEMINI_MODEL || "").trim();
  return configured || DEFAULT_GEMINI_MODEL;
}

export function getGeminiApiKey() {
  const key = (process.env.GEMINI_API_KEY || "").trim();
  return key || null;
}

export function getAiDiagnostics() {
  const apiKey = getGeminiApiKey();
  return {
    configured: Boolean(apiKey),
    model: getGeminiModel(),
    provider: "Google Gemini API",
  };
}
