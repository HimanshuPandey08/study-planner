"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Info, Loader2, LogIn } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  normalizeEmail,
  sanitizeRedirectPath,
} from "@/lib/validation";
import { Button } from "@/components/common/Button";
import { AuthShellCard } from "./AuthShellCard";

const INPUT_CLASS =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeRedirectPath(searchParams.get("next"), "/dashboard");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedIdentifier = identifier.trim();
    const errors = {};
    if (!trimmedIdentifier) {
      errors.identifier = "Please enter your username or email address.";
    }
    if (!password) {
      errors.password = "Please enter your password.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFormError("");
    setFieldErrors({});

    try {
      const isEmailLogin = trimmedIdentifier.includes("@");
      const res = isEmailLogin
        ? await authClient.signIn.email({
            email: normalizeEmail(trimmedIdentifier),
            password,
            rememberMe,
          })
        : await authClient.signIn.username({
            username: trimmedIdentifier,
            password,
            rememberMe,
          });

      if (res?.error) {
        if (res.error.status === 429) {
          setFormError(
            "Too many login attempts. Please wait a moment before trying again."
          );
        } else {
          // Generic error so user/email existence is never disclosed
          setFormError("Invalid username/email or password.");
        }
        setSubmitting(false);
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setFormError("Unable to sign in right now. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <AuthShellCard
      title="Welcome back"
      subtitle="Sign in with your username or email address to access your workspace."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-[var(--accent-blue)] hover:underline"
          >
            Create an account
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

        <div>
          <label
            htmlFor="login-identifier"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Username or email
          </label>
          <input
            id="login-identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value);
              if (fieldErrors.identifier) {
                setFieldErrors((prev) => ({ ...prev, identifier: null }));
              }
            }}
            placeholder="alex_student or alex@example.com"
            className={`${INPUT_CLASS} ${
              fieldErrors.identifier
                ? "border-[#E5486D] dark:border-[#F08AB7]"
                : ""
            }`}
          />
          {fieldErrors.identifier && (
            <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
              {fieldErrors.identifier}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: null }));
                }
              }}
              placeholder="Enter your password"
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
          {fieldErrors.password && (
            <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
              {fieldErrors.password}
            </p>
          )}
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-[var(--border-checkbox)] accent-[var(--accent-blue)]"
          />
          <span>Remember me on this device</span>
        </label>

        <Button
          type="submit"
          disabled={submitting}
          className="w-full"
          size="lg"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" />
              <span>Sign In</span>
            </>
          )}
        </Button>

        <div className="rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)] px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-[var(--text-secondary)]">
          <Info className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0 mt-0.5" />
          <span>
            Password recovery is not available yet. Please keep your password secure.
          </span>
        </div>
      </form>
    </AuthShellCard>
  );
}
