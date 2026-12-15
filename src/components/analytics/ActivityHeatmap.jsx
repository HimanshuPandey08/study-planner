"use client";

import { useMemo, useState } from "react";
import { buildActivityHeatmap } from "@/lib/analytics-utils";
import { formatDisplayDate } from "@/lib/date-utils";
import { Card, CardHeader } from "@/components/common/Card";

const LEVEL_STYLES = {
  0: "bg-[var(--heatmap-0)] border-[var(--heatmap-0-border)]",
  1: "bg-[#4F7DF3]/25 dark:bg-[#7295FF]/25 border-[#4F7DF3]/30 dark:border-[#7295FF]/35",
  2: "bg-[#4F7DF3]/55 dark:bg-[#7295FF]/55 border-[#4F7DF3]/60 dark:border-[#7295FF]/65",
  3: "bg-[#34B67A]/75 dark:bg-[#4BC995]/75 border-[#34B67A] dark:border-[#4BC995]",
  4: "bg-[#239B62] dark:bg-[#4BC995] border-[#1D8352] dark:border-[#6DE0B0]",
  rest: "bg-[var(--accent-purple)]/35 dark:bg-[var(--accent-purple)]/40 border-[var(--accent-indigo)]/60",
  future: "bg-[var(--surface-muted)]/40 border-dashed border-[var(--border-subtle)]/70",
};

export function ActivityHeatmap({
  tasks,
  activities,
  restDays = [],
  todayKey,
  dailyTarget,
  timezone,
  startOfWeek,
  dateFormat,
}) {
  const { weeks, monthLabels, target } = useMemo(
    () =>
      buildActivityHeatmap({
        tasks,
        activities,
        restDays,
        todayKey,
        dailyTarget,
        timezone,
        startOfWeek,
      }),
    [tasks, activities, restDays, todayKey, dailyTarget, timezone, startOfWeek]
  );

  const [selectedDayKey, setSelectedDayKey] = useState(null);

  const flatDays = useMemo(() => weeks.flat(), [weeks]);
  const activeDay =
    flatDays.find((d) => d.dateKey === selectedDayKey) ||
    flatDays.find((d) => d.isToday) ||
    null;

  const dayLabels =
    startOfWeek === "SUNDAY"
      ? ["", "Mon", "", "Wed", "", "Fri", ""]
      : ["Mon", "", "Wed", "", "Fri", "", "Sun"];

  const monthByWeek = new Map(
    monthLabels.map((m) => [m.weekIndex, m.label])
  );

  return (
    <Card>
      <CardHeader
        title="12-Month Activity Heatmap"
        subtitle={`Daily task completions over the past 52 weeks • Current target: ${target}+ tasks`}
        action={
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
            <div className="flex items-center gap-1">
              <span>Less</span>
              {[0, 1, 2, 3, 4].map((lvl) => (
                <span
                  key={lvl}
                  className={`h-3 w-3 rounded-[3px] border ${LEVEL_STYLES[lvl]}`}
                  title={
                    lvl === 0
                      ? "No activity"
                      : lvl < 3
                      ? "Some completed tasks"
                      : "Daily goal achieved"
                  }
                />
              ))}
              <span>More</span>
            </div>
            <span className="inline-flex items-center gap-1 pl-1 border-l border-[var(--border-subtle)]">
              <span className={`h-3 w-3 rounded-[3px] border ${LEVEL_STYLES.rest}`} />
              Rest day
            </span>
          </div>
        }
      />

      {/* Scrollable Heatmap Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="inline-block min-w-full">
          {/* Month labels */}
          <div className="flex items-center pl-8 mb-1.5 gap-[3px]">
            {weeks.map((_, weekIdx) => (
              <div
                key={weekIdx}
                className="w-3 text-[10px] text-[var(--text-secondary)] font-medium shrink-0"
              >
                {monthByWeek.get(weekIdx) || ""}
              </div>
            ))}
          </div>

          <div className="flex items-start gap-1.5">
            {/* Weekday axis labels */}
            <div className="grid grid-rows-7 gap-[3px] pr-1 text-[10px] text-[var(--text-secondary)] w-6 shrink-0">
              {dayLabels.map((lbl, idx) => (
                <div key={idx} className="h-3 leading-3">
                  {lbl}
                </div>
              ))}
            </div>

            {/* 52 Week Columns */}
            <div className="flex gap-[3px]">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                  {week.map((day) => {
                    const styleClass = day.isRestDay
                      ? LEVEL_STYLES.rest
                      : day.isFuture
                      ? LEVEL_STYLES.future
                      : LEVEL_STYLES[day.level];

                    const label = `${formatDisplayDate(
                      day.dateKey,
                      dateFormat
                    )}: ${
                      day.isRestDay
                        ? `Scheduled rest day${
                            day.restReason ? ` (${day.restReason})` : ""
                          }`
                        : day.isFuture
                        ? "Future date"
                        : `${day.count}/${day.target} tasks completed${
                            day.isProductive ? " (Goal achieved)" : ""
                          }`
                    }`;

                    return (
                      <button
                        key={day.dateKey}
                        type="button"
                        onMouseEnter={() => setSelectedDayKey(day.dateKey)}
                        onFocus={() => setSelectedDayKey(day.dateKey)}
                        onClick={() => setSelectedDayKey(day.dateKey)}
                        aria-label={label}
                        title={label}
                        className={`h-3 w-3 rounded-[3px] border transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] hover:scale-125 ${styleClass} ${
                          day.isToday
                            ? "ring-1 ring-[var(--text-primary)] ring-offset-1 ring-offset-[var(--surface)]"
                            : ""
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Day Inspector Footer */}
      <div className="mt-3 pt-3 border-t border-[var(--border-divider)] flex flex-wrap items-center justify-between gap-2 text-xs">
        {activeDay ? (
          <div className="flex flex-wrap items-center gap-2 text-[var(--text-primary)]">
            <span className="font-semibold">
              {formatDisplayDate(activeDay.dateKey, dateFormat, {
                includeWeekday: true,
              })}
            </span>
            <span className="text-[var(--text-secondary)]">•</span>
            <span>
              <strong>{activeDay.count}</strong> / {activeDay.target} tasks completed
            </span>

            {activeDay.isRestDay ? (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent-purple)]/15 text-[var(--accent-indigo)]">
                Scheduled Rest Day{activeDay.restReason ? `: ${activeDay.restReason}` : ""}
              </span>
            ) : activeDay.isFuture ? (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--surface-muted)] text-[var(--text-secondary)]">
                Upcoming
              </span>
            ) : activeDay.isProductive ? (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent-green)]/12 text-[var(--accent-green-text)]">
                Daily Goal Achieved
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--surface-secondary)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                Goal Not Met
              </span>
            )}
          </div>
        ) : (
          <span className="text-[var(--text-secondary)]">
            Hover or select any day cell to inspect daily completions, targets, and rest status.
          </span>
        )}
      </div>
    </Card>
  );
}
