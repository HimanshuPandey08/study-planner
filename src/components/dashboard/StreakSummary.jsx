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
  } = streakMetrics;

  return (
    <Card>
      <CardHeader
        title="Streak Summary"
        subtitle="Consistency based on completion dates"
        action={
          <Link
            href="/analytics"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#4F7DF3] hover:underline"
          >
            Streaks & Stats
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid grid-cols-3 gap-2.5 mb-4">
        <div className="rounded-xl bg-[#F5A623]/10 border border-[#F5A623]/20 p-3 text-center">
          <div className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-white text-[#F5A623] mb-1.5 shadow-2xs">
            <Flame className="h-4 w-4" />
          </div>
          <p className="text-lg font-bold text-[#202538]">{currentStreak}</p>
          <p className="text-[11px] text-[#788197]">Current Streak</p>
        </div>

        <div className="rounded-xl bg-[#A78BFA]/10 border border-[#A78BFA]/20 p-3 text-center">
          <div className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-white text-[#6366F1] mb-1.5 shadow-2xs">
            <Award className="h-4 w-4" />
          </div>
          <p className="text-lg font-bold text-[#202538]">{longestStreak}</p>
          <p className="text-[11px] text-[#788197]">Longest Streak</p>
        </div>

        <div className="rounded-xl bg-[#34B67A]/10 border border-[#34B67A]/20 p-3 text-center">
          <div className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-white text-[#34B67A] mb-1.5 shadow-2xs">
            <CalendarCheck2 className="h-4 w-4" />
          </div>
          <p className="text-lg font-bold text-[#202538]">
            {totalProductiveDays}
          </p>
          <p className="text-[11px] text-[#788197]">Productive Days</p>
        </div>
      </div>

      <div className="rounded-xl bg-[#F7F8FC] border border-[#E9ECF3] p-3 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#202538]">
            <Target className="h-3.5 w-3.5 text-[#4F7DF3]" />
            Daily Goal Progress
          </span>
          <span className="font-semibold text-[#202538]">
            {completedToday} / {dailyTarget}
          </span>
        </div>
        <ProgressBar
          value={goalProgressPercent}
          color={completedToday >= dailyTarget ? "#34B67A" : "#4F7DF3"}
          height="h-2"
          label="Daily goal progress in streak summary"
        />
      </div>
    </Card>
  );
}
