import "server-only";
import { APIError } from "better-auth/api";
import {
  normalizeEmail,
  normalizeUsername,
  validateEmailFormat,
  validateFullName,
  validatePasswordPolicy,
  validateUsernameFormat,
} from "@/lib/validation";

export function assertValidRegistrationInput(body) {
  const nameErr = validateFullName(body?.name);
  if (nameErr) {
    throw APIError.from("BAD_REQUEST", {
      message: nameErr,
      code: "INVALID_NAME",
    });
  }

  const usernameErr = validateUsernameFormat(body?.username);
  if (usernameErr) {
    throw APIError.from("BAD_REQUEST", {
      message: usernameErr,
      code: "INVALID_USERNAME",
    });
  }

  const emailErr = validateEmailFormat(body?.email);
  if (emailErr) {
    throw APIError.from("BAD_REQUEST", {
      message: emailErr,
      code: "INVALID_EMAIL",
    });
  }

  const passwordErr = validatePasswordPolicy(body?.password);
  if (passwordErr) {
    throw APIError.from("BAD_REQUEST", {
      message: passwordErr,
      code: "WEAK_PASSWORD",
    });
  }

  return {
    name: body.name.trim(),
    username: normalizeUsername(body.username),
    displayUsername: body.username.trim(),
    email: normalizeEmail(body.email),
  };
}

export function assertStrongPassword(password) {
  const err = validatePasswordPolicy(password);
  if (err) {
    throw APIError.from("BAD_REQUEST", {
      message: err,
      code: "WEAK_PASSWORD",
    });
  }
}

export function isTrustedSessionCookiePresent(cookieHeader) {
  if (!cookieHeader || typeof cookieHeader !== "string") return false;
  return /(?:^|;\s*)(?:__Secure-)?better-auth\.session_token=/.test(
    cookieHeader
  );
}
