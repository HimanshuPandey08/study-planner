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
                ? "bg-[#34B67A]/12 text-[#238D5C] border-[#34B67A]/25"
                : "bg-[#4F7DF3]/10 text-[#4F7DF3] border-[#4F7DF3]/25"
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
            <span className="text-2xl font-bold text-[#202538]">
              {completedToday}
            </span>
            <span className="text-sm text-[#788197]">
              / {dailyTarget} tasks completed today
            </span>
          </div>
          <span className="text-sm font-semibold text-[#202538]">
            {goalProgressPercent}%
          </span>
        </div>

        <ProgressBar
          value={goalProgressPercent}
          color={goalMet ? "#34B67A" : "#4F7DF3"}
          height="h-3"
          label="Daily study goal progress"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#788197]">
          <span>
            {goalMet
              ? "Today counts as a productive day toward your streak."
              : `Complete ${remainingForGoal} more task${
                  remainingForGoal === 1 ? "" : "s"
                } today to hit your daily goal.`}
          </span>

          <Link
            href="/settings"
            className="inline-flex items-center gap-1 font-medium text-[#4F7DF3] hover:underline"
          >
            <Settings2 className="h-3.5 w-3.5" />
            Adjust target
          </Link>
        </div>
      </div>
    </Card>
  );
}
