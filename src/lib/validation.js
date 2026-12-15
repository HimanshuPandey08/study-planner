export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;
export const USERNAME_ALLOWED_DESCRIPTION =
  "3-30 characters using letters, numbers, underscores (_), hyphens (-), or periods (.), starting and ending with a letter or number.";

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

const USERNAME_PATTERN =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9._-]{1,28}[a-zA-Z0-9])$/;

const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "api",
  "auth",
  "dashboard",
  "help",
  "login",
  "logout",
  "me",
  "null",
  "planner",
  "register",
  "root",
  "settings",
  "signup",
  "signin",
  "subjects",
  "analytics",
  "support",
  "system",
  "undefined",
  "user",
]);

const COMMON_WEAK_PASSWORDS = new Set([
  "123456789012",
  "1234567890123",
  "password1234",
  "password12345",
  "password123456",
  "qwertyuiop12",
  "qwerty123456",
  "letmein12345",
  "admin1234567",
  "welcome12345",
  "studyplanner",
  "studyplanner1",
  "iloveyou1234",
  "abc123456789",
  "passw0rd1234",
]);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeUsername(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function validateFullName(value) {
  if (typeof value !== "string") {
    return "Full name is required.";
  }
  const trimmed = value.trim();
  if (trimmed.length < 2) {
    return "Full name must be at least 2 characters.";
  }
  if (trimmed.length > 80) {
    return "Full name must be 80 characters or fewer.";
  }
  return null;
}

export function validateUsernameFormat(value) {
  if (typeof value !== "string") {
    return "Username is required.";
  }
  const trimmed = value.trim();
  if (trimmed.length < USERNAME_MIN_LENGTH) {
    return `Username must be at least ${USERNAME_MIN_LENGTH} characters.`;
  }
  if (trimmed.length > USERNAME_MAX_LENGTH) {
    return `Username must be ${USERNAME_MAX_LENGTH} characters or fewer.`;
  }
  if (!USERNAME_PATTERN.test(trimmed) || trimmed.includes("..")) {
    return USERNAME_ALLOWED_DESCRIPTION;
  }
  if (/^\d+$/.test(trimmed)) {
    return "Username cannot consist only of numbers.";
  }
  if (RESERVED_USERNAMES.has(trimmed.toLowerCase())) {
    return "This username is reserved. Please choose another.";
  }
  return null;
}

export function isAllowedUsername(value) {
  return validateUsernameFormat(value) === null;
}

export function validateEmailFormat(value) {
  const normalized = normalizeEmail(value);
  if (!normalized) {
    return "Email address is required.";
  }
  if (normalized.length > 254 || !EMAIL_PATTERN.test(normalized)) {
    return "Please enter a valid email address.";
  }
  return null;
}

export function evaluatePasswordStrength(password) {
  if (typeof password !== "string" || password.length === 0) {
    return {
      score: 0,
      label: "Empty",
      checks: {
        minLength: false,
        hasLower: false,
        hasUpper: false,
        hasNumber: false,
        hasSpecial: false,
        notCommon: true,
      },
    };
  }

  const lower = password.toLowerCase();
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[^a-zA-Z0-9\s]/.test(password);
  const minLength = password.length >= PASSWORD_MIN_LENGTH;
  const allSameChar = /^(.)\1+$/.test(password);
  const notCommon = !COMMON_WEAK_PASSWORDS.has(lower) && !allSameChar;

  const classCount = [hasLower, hasUpper, hasNumber, hasSpecial].filter(Boolean).length;

  let score = 0;
  if (minLength) score += 1;
  if (classCount >= 2) score += 1;
  if (classCount >= 3) score += 1;
  if (password.length >= 16 && classCount === 4 && notCommon) score += 1;
  if (!notCommon || !minLength) score = Math.min(score, 1);

  const labels = ["Very weak", "Weak", "Fair", "Good", "Strong"];

  return {
    score,
    label: labels[score] || "Weak",
    checks: {
      minLength,
      hasLower,
      hasUpper,
      hasNumber,
      hasSpecial,
      notCommon,
    },
  };
}

export function validatePasswordPolicy(password) {
  if (typeof password !== "string" || password.length === 0) {
    return "Password is required.";
  }
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`;
  }

  const strength = evaluatePasswordStrength(password);
  if (!strength.checks.notCommon) {
    return "This password is too common or repetitive. Please choose a stronger password.";
  }

  const classCount = [
    strength.checks.hasLower,
    strength.checks.hasUpper,
    strength.checks.hasNumber,
    strength.checks.hasSpecial,
  ].filter(Boolean).length;

  if (classCount < 3) {
    return "Include at least 3 of: uppercase letters, lowercase letters, numbers, and special characters.";
  }

  return null;
}

export function sanitizeRedirectPath(rawPath, fallback = "/dashboard") {
  if (typeof rawPath !== "string") return fallback;
  const trimmed = rawPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.includes("://")
  ) {
    return fallback;
  }
  return trimmed;
}
