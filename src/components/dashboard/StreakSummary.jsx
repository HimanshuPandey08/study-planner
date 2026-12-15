"use client";

import Link from "next/link";
import { ArrowRight, Award, CalendarCheck2, Flame, Target } from "lucide-react";
import { useApp } from "@/context/AppProvider";
import { Card, CardHeader } from "@/components/common/Card";
import { ProgressBar } from "@/components/common/ProgressBar";

export function StreakSummary() {
  const { streakMetrics } = useApp();
  const {
    currentStreak,
    longestStreak,
    totalProductiveDays,
    completedToday,
    dailyTarget,
    goalProgressPercent,
    isTodayRestDay,
  } = streakMetrics;

  return (
    <Card>
      <CardHeader
        title="Streak Summary"
        subtitle="Consistency based on completion dates"
        action={
          <Link
            href="/analytics"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-blue)] hover:underline"
          >
            Streaks & Stats
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid grid-cols-3 gap-2.5 mb-4">
        <div className="rounded-xl bg-[var(--accent-orange)]/12 border border-[var(--accent-orange)]/25 p-3 text-center">
          <div className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-[var(--surface)] text-[var(--accent-orange)] mb-1.5 shadow-2xs">
            <Flame className="h-4 w-4" />
          </div>
          <p className="text-lg font-bold text-[var(--text-primary)]">
            {currentStreak}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Current Streak
          </p>
        </div>

        <div className="rounded-xl bg-[var(--accent-purple)]/12 border border-[var(--accent-purple)]/25 p-3 text-center">
          <div className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-[var(--surface)] text-[var(--accent-indigo)] mb-1.5 shadow-2xs">
            <Award className="h-4 w-4" />
          </div>
          <p className="text-lg font-bold text-[var(--text-primary)]">
            {longestStreak}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Longest Streak
          </p>
        </div>

        <div className="rounded-xl bg-[var(--accent-green)]/12 border border-[var(--accent-green)]/25 p-3 text-center">
          <div className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-[var(--surface)] text-[var(--accent-green)] mb-1.5 shadow-2xs">
            <CalendarCheck2 className="h-4 w-4" />
          </div>
          <p className="text-lg font-bold text-[var(--text-primary)]">
            {totalProductiveDays}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Productive Days
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)] p-3 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
            <Target className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
            Daily Goal Progress
          </span>
          <span className="font-semibold text-[var(--text-primary)]">
            {isTodayRestDay ? "Rest Day Protected" : `${completedToday} / ${dailyTarget}`}
          </span>
        </div>
        <ProgressBar
          value={goalProgressPercent}
          color={
            completedToday >= dailyTarget
              ? "var(--accent-green)"
              : "var(--accent-blue)"
          }
          height="h-2"
          label="Daily goal progress in streak summary"
        />
      </div>
    </Card>
  );
}
