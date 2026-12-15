"use client";

import { useMemo } from "react";
import { computeAnalyticsData } from "@/lib/analytics-utils";
import { useApp } from "@/context/AppProvider";
import { Card, CardHeader } from "@/components/common/Card";

export function WeeklyActivity() {
  const { tasks, subjects, activities, restDays, todayKey, settings } =
    useApp();

  const { last7DaysSeries } = useMemo(
    () =>
      computeAnalyticsData({
        tasks,
        subjects,
        todayKey,
        range: "7d",
        dailyTarget: settings.dailyTarget,
        timezone: settings.timezone,
        startOfWeek: settings.startOfWeek,
        activities,
        restDays,
      }),
    [
      tasks,
      subjects,
      todayKey,
      settings.dailyTarget,
      settings.timezone,
      settings.startOfWeek,
      activities,
      restDays,
    ]
  );

  const maxCount = Math.max(
    settings.dailyTarget,
    ...last7DaysSeries.map((d) => d.completed),
    1
  );
  const totalWeekCompleted = last7DaysSeries.reduce(
    (sum, d) => sum + d.completed,
    0
  );

  return (
    <Card>
      <CardHeader
        title="Weekly Activity Summary"
        subtitle={`Completed tasks across the last 7 days (${totalWeekCompleted} total)`}
      />

      <div className="pt-2">
        <div className="grid grid-cols-7 gap-2 items-end h-36">
          {last7DaysSeries.map((day) => {
            const heightPct = Math.round((day.completed / maxCount) * 100);
            const hitTarget = day.completed >= settings.dailyTarget;
            const isToday = day.dateKey === todayKey;

            return (
              <div
                key={day.dateKey}
                className="flex flex-col items-center h-full justify-end gap-1.5 group"
                title={`${day.fullLabel}: ${day.completed} completed task${
                  day.completed === 1 ? "" : "s"
                }`}
              >
                <span className="text-[11px] font-semibold text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
                  {day.completed}
                </span>
                <div className="w-full max-w-[34px] h-24 bg-[var(--surface-muted)] rounded-xl flex items-end overflow-hidden p-0.5">
                  <div
                    className="w-full rounded-lg transition-all duration-300"
                    style={{
                      height: `${day.completed === 0 ? 4 : Math.max(14, heightPct)}%`,
                      backgroundColor:
                        day.completed === 0
                          ? "var(--border-hover)"
                          : hitTarget
                          ? "var(--accent-green)"
                          : "var(--accent-blue)",
                    }}
                  />
                </div>
                <span
                  className={`text-[11px] font-medium ${
                    isToday
                      ? "text-[var(--accent-blue)] font-semibold"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-[var(--border-divider)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent-green)]" />
              Goal met ({settings.dailyTarget}+)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent-blue)]" />
              In progress
            </span>
          </div>
          <span>Last 7 days</span>
        </div>
      </div>
    </Card>
  );
}
