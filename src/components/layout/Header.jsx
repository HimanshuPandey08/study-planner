"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, Menu, Plus } from "lucide-react";
import { formatDisplayDate } from "@/lib/date-utils";
import { useApp } from "@/context/AppProvider";
import { Button } from "@/components/common/Button";
import { ThemeToggle } from "./ThemeToggle";
import { getPageTitleForPath } from "./nav-items";

export function Header({ onOpenMobileNav }) {
  const pathname = usePathname();
  const {
    todayKey,
    selectedPlannerDate,
    settings,
    streakMetrics,
    openTaskModal,
  } = useApp();

  const pageTitle = getPageTitleForPath(pathname);
  const formattedToday = formatDisplayDate(todayKey, settings.dateFormat, {
    includeWeekday: true,
  });

  const quickAddDate =
    pathname.startsWith("/planner") && selectedPlannerDate
      ? selectedPlannerDate
      : todayKey;

  return (
    <header className="sticky top-0 z-30 bg-[var(--header-bg)] backdrop-blur-xs border-b border-[var(--border-subtle)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 -ml-1.5 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold text-[var(--text-primary)] tracking-tight truncate">
              {pageTitle}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] truncate hidden sm:block">
              {formattedToday}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <Link
            href="/analytics"
            title="View streaks and statistics"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent-orange)]/12 border border-[var(--accent-orange)]/25 text-xs font-semibold text-[var(--accent-orange-text)] hover:bg-[var(--accent-orange)]/18 transition-colors"
          >
            <Flame className="h-3.5 w-3.5 text-[var(--accent-orange)]" />
            <span>
              {streakMetrics.currentStreak} day
              {streakMetrics.currentStreak === 1 ? "" : "s"}
            </span>
          </Link>

          <ThemeToggle />

          <Button
            size="md"
            onClick={() => openTaskModal({ defaultDate: quickAddDate })}
            aria-label="Quick add study task"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden xs:inline sm:inline">Add Task</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
