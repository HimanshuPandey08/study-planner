"use client";

import Link from "next/link";
import { AlertTriangle, GraduationCap, Home, LayoutDashboard, RefreshCw } from "lucide-react";
import { Button } from "@/components/common/Button";

export function ErrorFallbackCard({
  error,
  onRetry,
  homeHref = "/",
  homeLabel = "Go to Home",
  fullScreen = false,
}) {
  const message = String(error?.message || "").toLowerCase();
  const isNetworkOrDb =
    message.includes("database") ||
    message.includes("connection") ||
    message.includes("fetch") ||
    message.includes("network") ||
    message.includes("timeout") ||
    message.includes("unavailable");

  const title = isNetworkOrDb
    ? "Connection interrupted"
    : "Something went wrong";
  const description = isNetworkOrDb
    ? "We couldn't reach Study Planner services right now. Check your connection and try again."
    : "An unexpected issue occurred while rendering this page. Your study data remains safe.";

  return (
    <div
      className={`flex items-center justify-center px-4 py-12 ${
        fullScreen
          ? "min-h-screen bg-[var(--background)] text-[var(--text-primary)]"
          : "min-h-[380px]"
      }`}
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 sm:p-8 shadow-[var(--card-shadow)] text-center space-y-5">
        <div className="flex items-center justify-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <div className="h-8 w-8 rounded-xl bg-[var(--accent-blue)] text-white flex items-center justify-center">
            <GraduationCap className="h-4 w-4" />
          </div>
          <span>Study Planner</span>
        </div>

        <div className="mx-auto h-12 w-12 rounded-2xl bg-[#E5486D]/12 border border-[#E5486D]/25 text-[#E5486D] dark:text-[#F08AB7] flex items-center justify-center">
          <AlertTriangle className="h-6 w-6" />
        </div>

        <div className="space-y-2">
          <h1 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
            {title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {description}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          {onRetry && (
            <Button onClick={onRetry} className="w-full sm:w-auto">
              <RefreshCw className="h-4 w-4" />
              Try Again
            </Button>
          )}
          <Link
            href={homeHref}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)] hover:bg-[var(--surface-muted)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors"
          >
            {homeHref === "/dashboard" ? (
              <LayoutDashboard className="h-4 w-4" />
            ) : (
              <Home className="h-4 w-4" />
            )}
            {homeLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
