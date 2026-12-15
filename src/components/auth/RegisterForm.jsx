"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
  UserPlus,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  PASSWORD_MIN_LENGTH,
  USERNAME_ALLOWED_DESCRIPTION,
  evaluatePasswordStrength,
  normalizeEmail,
  validateEmailFormat,
  validateFullName,
  validatePasswordPolicy,
  validateUsernameFormat,
} from "@/lib/validation";
import { Button } from "@/components/common/Button";
import { AuthShellCard } from "./AuthShellCard";

const INPUT_CLASS =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35";

const STRENGTH_BAR_COLORS = [
  "bg-[#E5486D]",
  "bg-[#E5486D]",
  "bg-[var(--accent-orange)]",
  "bg-[var(--accent-blue)]",
  "bg-[var(--accent-green)]",
];

export function RegisterForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [usernameAvailability, setUsernameAvailability] = useState({
    checkedFor: "",
    state: "idle", // idle | available | taken
    message: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const passwordStrength = evaluatePasswordStrength(password);
  const trimmedUsername = username.trim();
  const liveUsernameFormatError = trimmedUsername
    ? validateUsernameFormat(trimmedUsername)
    : null;

  useEffect(() => {
    if (!trimmedUsername || liveUsernameFormatError) {
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await authClient.isUsernameAvailable({
          username: trimmedUsername,
        });
        if (cancelled) return;
        setUsernameAvailability(
          res?.data?.available
            ? {
                checkedFor: trimmedUsername,
                state: "available",
                message: "Username is available.",
              }
            : {
                checkedFor: trimmedUsername,
                state: "taken",
                message: "This username is unavailable.",
              }
        );
      } catch {
        if (!cancelled) {
          setUsernameAvailability({
            checkedFor: trimmedUsername,
            state: "idle",
            message: "",
          });
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmedUsername, liveUsernameFormatError]);

  const usernameStatus = !trimmedUsername
    ? { state: "idle", message: "" }
    : liveUsernameFormatError
    ? { state: "invalid", message: liveUsernameFormatError }
    : usernameAvailability.checkedFor === trimmedUsername
    ? usernameAvailability
    : { state: "checking", message: "Checking availability..." };

  const clearError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const errors = {};
    const nameErr = validateFullName(name);
    if (nameErr) errors.name = nameErr;

    const usernameErr = validateUsernameFormat(username);
    if (usernameErr) errors.username = usernameErr;

    const emailErr = validateEmailFormat(email);
    if (emailErr) errors.email = emailErr;

    const passErr = validatePasswordPolicy(password);
    if (passErr) errors.password = passErr;

    if (confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFormError("");
    setFieldErrors({});

    try {
      const res = await authClient.signUp.email({
        name: name.trim(),
        username: username.trim(),
        email: normalizeEmail(email),
        password,
      });

      if (res?.error) {
        if (res.error.status === 429) {
          setFormError(
            "Too many registration attempts. Please wait a moment and try again."
          );
        } else {
          setFormError(
            res.error.message || "Unable to create your account. Please verify your details."
          );
        }
        setSubmitting(false);
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setFormError("Unable to create your account right now. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <AuthShellCard
      title="Create your account"
      subtitle="Start your private Study Planner workspace for subjects, tasks, and streaks."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[var(--accent-blue)] hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#E5486D]/35 bg-[#E5486D]/10 px-3.5 py-2.5 text-xs text-[#C84B7F] dark:text-[#F7A6CA]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {/* Full Name */}
        <div>
          <label
            htmlFor="register-name"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Full name
          </label>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearError("name");
            }}
            placeholder="Alex Rivera"
            className={`${INPUT_CLASS} ${
              fieldErrors.name ? "border-[#E5486D] dark:border-[#F08AB7]" : ""
            }`}
          />
          {fieldErrors.name && (
            <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
              {fieldErrors.name}
            </p>
          )}
        </div>

        {/* Username */}
        <div>
          <label
            htmlFor="register-username"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Username
          </label>
          <input
            id="register-username"
            name="username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              clearError("username");
            }}
            placeholder="alex_student"
            className={`${INPUT_CLASS} ${
              fieldErrors.username || usernameStatus.state === "taken"
                ? "border-[#E5486D] dark:border-[#F08AB7]"
                : ""
            }`}
          />
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            {USERNAME_ALLOWED_DESCRIPTION}
          </p>
          {fieldErrors.username ? (
            <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
              {fieldErrors.username}
            </p>
          ) : usernameStatus.message ? (
            <p
              className={`mt-1 text-xs flex items-center gap-1 ${
                usernameStatus.state === "available"
                  ? "text-[var(--accent-green-text)]"
                  : usernameStatus.state === "checking"
                  ? "text-[var(--text-secondary)]"
                  : "text-[#C84B7F] dark:text-[#F7A6CA]"
              }`}
            >
              {usernameStatus.state === "available" && (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>{usernameStatus.message}</span>
            </p>
          ) : null}
        </div>

        {/* Email */}
        <div>
          <label
            htmlFor="register-email"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Email address
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearError("email");
            }}
            placeholder="alex@example.com"
            className={`${INPUT_CLASS} ${
              fieldErrors.email ? "border-[#E5486D] dark:border-[#F08AB7]" : ""
            }`}
          />
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
              {fieldErrors.email}
            </p>
          )}
        </div>

        {/* Password */}
        <div>
          <label
            htmlFor="register-password"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearError("password");
              }}
              placeholder={`Minimum ${PASSWORD_MIN_LENGTH} characters`}
              className={`${INPUT_CLASS} pr-10 ${
                fieldErrors.password
                  ? "border-[#E5486D] dark:border-[#F08AB7]"
                  : ""
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          {password.length > 0 && (
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[var(--text-secondary)]">
                  Password strength
                </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {passwordStrength.label}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 rounded-full transition-colors ${
                      passwordStrength.score >= step
                        ? STRENGTH_BAR_COLORS[passwordStrength.score]
                        : "bg-[var(--surface-track)]"
                    }`}
                  />
                ))}
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Use 12+ characters with at least 3 of: uppercase, lowercase, numbers, and special characters.
              </p>
            </div>
          )}

          {fieldErrors.password && (
            <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
              {fieldErrors.password}
            </p>
          )}
        </div>

        {/* Confirm Password */}
        <div>
          <label
            htmlFor="register-confirm-password"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Confirm password
          </label>
          <div className="relative">
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                clearError("confirmPassword");
              }}
              placeholder="Re-enter your password"
              className={`${INPUT_CLASS} pr-10 ${
                fieldErrors.confirmPassword
                  ? "border-[#E5486D] dark:border-[#F08AB7]"
                  : ""
              }`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? "Hide confirm password"
                  : "Show confirm password"
              }
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {fieldErrors.confirmPassword && (
            <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
              {fieldErrors.confirmPassword}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={submitting || usernameStatus.state === "taken"}
          className="w-full"
          size="lg"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Creating account...</span>
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              <span>Create Account</span>
            </>
          )}
        </Button>

        <div className="rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)] px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-[var(--text-secondary)]">
          <Info className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0 mt-0.5" />
          <span>
            Email verification and password recovery are not yet available in this version.
          </span>
        </div>
      </form>
    </AuthShellCard>
  );
}
