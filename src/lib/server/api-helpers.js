import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isTransientNeonError } from "@/lib/server/study-service";

export function isValidId(id) {
  return typeof id === "string" && /^[a-zA-Z0-9_-]{3,64}$/.test(id.trim());
}

export async function parseJsonBody(request) {
  try {
    const data = await request.json();
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { error: "Invalid JSON payload." };
    }
    return { data };
  } catch {
    return { error: "Malformed JSON request body." };
  }
}

export function jsonError(message, status = 400, details = undefined) {
  return NextResponse.json(
    details ? { error: message, details } : { error: message },
    { status }
  );
}

/**
 * Formats an error safely for server-side structured logs without exposing credentials.
 */
export function formatSafeServerError(error, operation = undefined) {
  if (!error || typeof error !== "object") {
    return { operation, message: String(error || "Unknown non-object error") };
  }

  const sanitize = (str) =>
    typeof str === "string"
      ? str
          .replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, "[REDACTED_CONNECTION_URL]")
          .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]")
      : str;

  return {
    ...(operation ? { operation } : {}),
    name: error.name || error.constructor?.name || "Error",
    code: error.code || error.errorCode || error.statusCode || undefined,
    message: sanitize(error.message || error.reason || "No error message"),
    meta: error.meta || undefined,
    cause: error.cause
      ? {
          name: error.cause.name || error.cause.constructor?.name,
          code: error.cause.code || error.cause.statusCode,
          message: sanitize(error.cause.message),
        }
      : undefined,
    ...(process.env.NODE_ENV !== "production" && error.stack
      ? { stack: sanitize(error.stack) }
      : {}),
  };
}

export function handleApiError(
  error,
  fallbackMessage = "Database operation failed.",
  operation = undefined
) {
  if (error?.code === "P2002") {
    return jsonError("A record with this unique value already exists.", 409);
  }
  if (error?.code === "P2025") {
    return jsonError("Requested record was not found.", 404);
  }
  if (error?.code === "P2003") {
    return jsonError("Referenced record does not exist.", 400);
  }
  if (error?.statusCode && error?.message) {
    return jsonError(error.message, error.statusCode, error.details);
  }

  const requestId = randomUUID().slice(0, 8);
  const safeDiag = formatSafeServerError(error, operation);
  console.error(`[StudyPlanner API Error:${requestId}]`, safeDiag);

  if (isTransientNeonError(error)) {
    return NextResponse.json(
      {
        error: "Database is temporarily unavailable. Please try again in a moment.",
        requestId,
      },
      { status: 503 }
    );
  }

  return NextResponse.json(
    { error: fallbackMessage, requestId },
    { status: 500 }
  );
}
