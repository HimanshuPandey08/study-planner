"use client";

import { CheckCircle2, Minus, Plus, Target } from "lucide-react";
import { Card, CardHeader } from "@/components/common/Card";

export function DailyGoalSettings({ dailyTarget, streakMetrics, onChangeTarget }) {
  const handleStep = (delta) => {
    const next = Math.max(1, Math.min(20, Number(dailyTarget) + delta));
    onChangeTarget(next);
  };

  return (
    <Card>
      <CardHeader
        title="Daily Study Goals"
        subtitle="Minimum completed tasks required per calendar day to earn a productive day and extend your streak"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)] p-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] flex items-center justify-center shrink-0">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Minimum completed tasks per day
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Changes immediately recalculate your Dashboard goal progress,
              heatmap intensity, and streaks.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            disabled={dailyTarget <= 1}
            aria-label="Decrease daily target"
            className="h-9 w-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-track)] text-[var(--text-primary)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            <Minus className="h-4 w-4" />
          </button>

          <input
            type="number"
            min={1}
            max={20}
            aria-label="Minimum completed tasks per day"
            value={dailyTarget}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              if (!Number.isNaN(val)) {
                onChangeTarget(Math.max(1, Math.min(20, val)));
              }
            }}
            className="h-9 w-16 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] text-center text-sm font-bold text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
          />

          <button
            type="button"
            onClick={() => handleStep(1)}
            disabled={dailyTarget >= 20}
            aria-label="Increase daily target"
            className="h-9 w-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-track)] text-[var(--text-primary)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5 text-[var(--accent-green-text)] font-medium">
          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-green)]" />
          Active Streak: {streakMetrics.currentStreak} day
          {streakMetrics.currentStreak === 1 ? "" : "s"}
        </span>
        <span>
          Productive Days with target {dailyTarget}:{" "}
          <strong className="text-[var(--text-primary)]">
            {streakMetrics.totalProductiveDays}
          </strong>
        </span>
      </div>
    </Card>
  );
}
