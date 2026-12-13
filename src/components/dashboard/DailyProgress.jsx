"use client";

import Link from "next/link";
import { CheckCircle2, Settings2, Target } from "lucide-react";
import { useApp } from "@/context/AppProvider";
import { Card, CardHeader } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { ProgressBar } from "@/components/common/ProgressBar";

export function DailyProgress() {
  const { streakMetrics } = useApp();
  const {
    completedToday,
    dailyTarget,
    remainingForGoal,
    goalMet,
    goalProgressPercent,
  } = streakMetrics;

  return (
    <Card>
      <CardHeader
        title="Daily Progress"
        subtitle="Counts all tasks completed today toward your streak target"
        action={
          <Badge
            className={
              goalMet
                ? "bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25"
                : "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25"
            }
          >
            {goalMet ? (
              <>
                <CheckCircle2 className="h-3 w-3" />
                Goal Achieved
              </>
            ) : (
              <>
                <Target className="h-3 w-3" />
                In Progress
              </>
            )}
          </Badge>
        }
      />

      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-[var(--text-primary)]">
              {completedToday}
            </span>
            <span className="text-sm text-[var(--text-secondary)]">
              / {dailyTarget} tasks completed today
            </span>
          </div>
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            {goalProgressPercent}%
          </span>
        </div>

        <ProgressBar
          value={goalProgressPercent}
          color={goalMet ? "var(--accent-green)" : "var(--accent-blue)"}
          height="h-3"
          label="Daily study goal progress"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[var(--text-secondary)]">
          <span>
            {goalMet
              ? "Today counts as a productive day toward your streak."
              : `Complete ${remainingForGoal} more task${
                  remainingForGoal === 1 ? "" : "s"
                } today to hit your daily goal.`}
          </span>

          <Link
            href="/settings"
            className="inline-flex items-center gap-1 font-medium text-[var(--accent-blue)] hover:underline"
          >
            <Settings2 className="h-3.5 w-3.5" />
            Adjust target
          </Link>
        </div>
      </div>
    </Card>
  );
}
