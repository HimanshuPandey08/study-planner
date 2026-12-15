"use client";

import Link from "next/link";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { APP_INFO } from "@/lib/constants";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export function AuthShellCard({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)] text-[var(--text-primary)]">
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-sm font-bold text-[var(--text-primary)]"
        >
          <div className="h-9 w-9 rounded-xl bg-[var(--accent-blue)] text-white flex items-center justify-center shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span>{APP_INFO.name}</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3 py-2 rounded-xl hover:bg-[var(--surface-secondary)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-md space-y-5">
          <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-7 shadow-[var(--card-shadow)] space-y-5">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                {title}
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {subtitle}
              </p>
            </div>

            {children}
          </div>

          {footer && (
            <div className="text-center text-xs sm:text-sm text-[var(--text-secondary)]">
              {footer}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
