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

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-[#F7F8FC] border border-[#E9ECF3] p-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#4F7DF3]/12 text-[#4F7DF3] flex items-center justify-center shrink-0">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#202538]">
              Minimum completed tasks per day
            </p>
            <p className="text-xs text-[#788197] mt-0.5">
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
            className="h-9 w-9 rounded-xl border border-[#E9ECF3] bg-white hover:bg-[#F1F4FA] text-[#202538] flex items-center justify-center disabled:opacity-40 cursor-pointer"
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
            className="h-9 w-16 rounded-xl border border-[#E9ECF3] bg-white text-center text-sm font-bold text-[#202538] focus:outline-none focus:ring-2 focus:ring-[#4F7DF3]/30"
          />

          <button
            type="button"
            onClick={() => handleStep(1)}
            disabled={dailyTarget >= 20}
            aria-label="Increase daily target"
            className="h-9 w-9 rounded-xl border border-[#E9ECF3] bg-white hover:bg-[#F1F4FA] text-[#202538] flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#788197]">
        <span className="inline-flex items-center gap-1.5 text-[#238D5C] font-medium">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#34B67A]" />
          Active Streak: {streakMetrics.currentStreak} day
          {streakMetrics.currentStreak === 1 ? "" : "s"}
        </span>
        <span>
          Productive Days with target {dailyTarget}:{" "}
          <strong className="text-[#202538]">
            {streakMetrics.totalProductiveDays}
          </strong>
        </span>
      </div>
    </Card>
  );
}
