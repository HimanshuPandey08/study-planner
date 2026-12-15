"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Database, GraduationCap, Home, RefreshCw } from "lucide-react";
import { Button } from "@/components/common/Button";

export function DatabaseUnavailableState({
  title = "Database temporarily unreachable",
  description = "We couldn't verify your workspace connection right now. Your account and study data remain safe — please retry in a moment.",
}) {
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = () => {
    setRetrying(true);
    router.refresh();
    window.setTimeout(() => setRetrying(false), 1200);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)] text-[var(--text-primary)] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 sm:p-8 shadow-[var(--card-shadow)] text-center space-y-5">
        <div className="flex items-center justify-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <div className="h-8 w-8 rounded-xl bg-[var(--accent-blue)] text-white flex items-center justify-center">
            <GraduationCap className="h-4 w-4" />
          </div>
          <span>Study Planner</span>
        </div>

        <div className="mx-auto h-12 w-12 rounded-2xl bg-[var(--accent-orange)]/12 border border-[var(--accent-orange)]/25 text-[var(--accent-orange)] flex items-center justify-center">
          <Database className="h-6 w-6" />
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
          <Button
            onClick={handleRetry}
            disabled={retrying}
            className="w-full sm:w-auto"
          >
            <RefreshCw
              className={`h-4 w-4 ${retrying ? "animate-spin" : ""}`}
            />
            {retrying ? "Retrying..." : "Retry Connection"}
          </Button>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)] hover:bg-[var(--surface-muted)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors"
          >
            <Home className="h-4 w-4" />
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
