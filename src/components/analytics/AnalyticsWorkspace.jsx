"use client";

import { useMemo, useState } from "react";
import { ANALYTICS_RANGES } from "@/lib/constants";
import { computeAnalyticsData } from "@/lib/analytics-utils";
import { useApp } from "@/context/AppProvider";
import { StreakCard } from "./StreakCard";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { StatisticsCards } from "./StatisticsCards";
import { ProductivityCharts } from "./ProductivityCharts";

export function AnalyticsWorkspace() {
  const { tasks, subjects, activities, todayKey, settings, streakMetrics } =
    useApp();
  const [range, setRange] = useState("30d");

  const activeRangeMeta =
    ANALYTICS_RANGES.find((r) => r.value === range) || ANALYTICS_RANGES[1];

  const analytics = useMemo(
    () =>
      computeAnalyticsData({
        tasks,
        subjects,
        todayKey,
        range,
        dailyTarget: settings.dailyTarget,
        timezone: settings.timezone,
        activities,
      }),
    [
      tasks,
      subjects,
      todayKey,
      range,
      settings.dailyTarget,
      settings.timezone,
      activities,
    ]
  );

  return (
    <div className="space-y-6">
      {/* Header + Time Filter Bar */}
      <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-[var(--card-shadow)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Consistency & Study Analytics
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            All metrics update live as tasks are completed, reopened, or added.
          </p>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)]"
          role="tablist"
          aria-label="Analytics time period"
        >
          {ANALYTICS_RANGES.map((item) => {
            const active = range === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRange(item.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--surface)] text-[var(--accent-blue)] shadow-2xs border border-[var(--border-subtle)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <StreakCard streakMetrics={streakMetrics} />

      <StatisticsCards
        analytics={analytics}
        rangeLabel={activeRangeMeta.label}
      />

      <ActivityHeatmap
        tasks={tasks}
        activities={activities}
        todayKey={todayKey}
        dailyTarget={settings.dailyTarget}
        timezone={settings.timezone}
        startOfWeek={settings.startOfWeek}
        dateFormat={settings.dateFormat}
      />

      <ProductivityCharts
        analytics={analytics}
        dailyTarget={settings.dailyTarget}
        rangeLabel={activeRangeMeta.label}
      />
    </div>
  );
}
