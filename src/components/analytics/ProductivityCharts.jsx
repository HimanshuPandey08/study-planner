"use client";

import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Coffee,
  TrendingUp,
} from "lucide-react";
import { Card, CardHeader } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { EmptyState } from "@/components/common/EmptyState";

export function ProductivityCharts({ analytics, dailyTarget, rangeLabel }) {
  const {
    currentWeekAnalytics,
    monthlyAnalytics,
    monthlySeries,
    subjectDistribution,
    durationTrend,
  } = analytics;

  const [hoveredTrendIdx, setHoveredTrendIdx] = useState(null);

  const weeklyMax = Math.max(
    dailyTarget,
    ...currentWeekAnalytics.days.map((d) => Math.max(d.completed, d.target)),
    1
  );
  const monthlyMax = Math.max(
    ...monthlySeries.map((m) => m.completed),
    1
  );

  // SVG Completed Tasks Trend geometry
  const svgW = 520;
  const svgH = 180;
  const padX = 24;
  const padY = 20;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;
  const maxTrendCount = Math.max(
    ...durationTrend.map((p) => p.completed || 0),
    dailyTarget,
    1
  );

  const trendPoints = durationTrend.map((point, idx) => {
    const x =
      durationTrend.length === 1
        ? padX + plotW / 2
        : padX + (idx / (durationTrend.length - 1)) * plotW;
    const y = padY + plotH - ((point.completed || 0) / maxTrendCount) * plotH;
    return { ...point, x, y };
  });

  const linePath = trendPoints
    .map(
      (pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
    )
    .join(" ");

  const areaPath =
    trendPoints.length > 0
      ? `${linePath} L ${trendPoints[trendPoints.length - 1].x.toFixed(1)} ${(
          padY + plotH
        ).toFixed(1)} L ${trendPoints[0].x.toFixed(1)} ${(padY + plotH).toFixed(
          1
        )} Z`
      : "";

  const activeTrendPoint =
    hoveredTrendIdx !== null
      ? trendPoints[hoveredTrendIdx]
      : trendPoints[trendPoints.length - 1] || null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Current Week Analytics */}
        <Card>
          <CardHeader
            title="Current Week Productivity"
            subtitle={`Completed vs. daily target (${currentWeekAnalytics.completedTotal} completed • ${currentWeekAnalytics.goalAchievementRate}% goal rate)`}
            action={
              <Badge className="bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25">
                {currentWeekAnalytics.productiveDays} goal day
                {currentWeekAnalytics.productiveDays === 1 ? "" : "s"}
              </Badge>
            }
          />

          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-3">
            {currentWeekAnalytics.days.map((day) => {
              const pct = Math.round((day.completed / weeklyMax) * 100);
              return (
                <div
                  key={day.dateKey}
                  className="flex flex-col items-center justify-end h-full gap-1.5"
                  title={`${day.fullLabel}: ${day.completed}/${day.target} tasks${
                    day.isRestDay ? " (Rest Day)" : day.achieved ? " (Goal met)" : ""
                  }`}
                >
                  <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                    {day.isRestDay ? (
                      <Coffee className="h-3.5 w-3.5 text-[var(--accent-indigo)]" />
                    ) : (
                      `${day.completed}/${day.target}`
                    )}
                  </span>
                  <div className="w-full max-w-[38px] h-28 bg-[var(--surface-muted)] rounded-xl flex items-end p-0.5 overflow-hidden">
                    <div
                      className="w-full rounded-lg transition-all duration-300"
                      style={{
                        height: `${
                          day.isRestDay
                            ? 28
                            : day.completed === 0
                            ? 4
                            : Math.max(12, pct)
                        }%`,
                        backgroundColor: day.isRestDay
                          ? "var(--accent-purple)"
                          : day.completed === 0
                          ? "var(--border-hover)"
                          : day.achieved
                          ? "var(--accent-green)"
                          : "var(--accent-blue)",
                      }}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-medium ${
                      day.isToday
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

          <div className="mt-4 pt-3 border-t border-[var(--border-divider)] flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent-green)]" />
              Goal Achieved
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent-blue)]" />
              In Progress
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent-purple)]" />
              Rest Day
            </span>
          </div>
        </Card>

        {/* 2. Monthly Overview & Previous Month Comparison */}
        <Card>
          <CardHeader
            title={`Monthly Overview — ${monthlyAnalytics.monthLabel}`}
            subtitle="Completed, scheduled, productive, missed & rest day breakdown"
            action={
              <Badge className="bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25">
                {monthlyAnalytics.goalAchievementRate}% goal rate
              </Badge>
            }
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)] p-3">
              <p className="text-[11px] text-[var(--text-secondary)]">Completed</p>
              <p className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
                {monthlyAnalytics.totalCompletedTasks}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)] p-3">
              <p className="text-[11px] text-[var(--text-secondary)]">Scheduled</p>
              <p className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
                {monthlyAnalytics.totalScheduledTasks}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--accent-green)]/10 border border-[var(--accent-green)]/25 p-3">
              <p className="text-[11px] text-[var(--accent-green-text)]">Productive Days</p>
              <p className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
                {monthlyAnalytics.productiveDays}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--accent-pink)]/10 border border-[var(--accent-pink)]/25 p-3">
              <p className="text-[11px] text-[var(--accent-pink-text)]">Missed Days</p>
              <p className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
                {monthlyAnalytics.missedDays}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--accent-purple)]/12 border border-[var(--accent-purple)]/25 p-3">
              <p className="text-[11px] text-[var(--accent-indigo)]">Rest Days</p>
              <p className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
                {monthlyAnalytics.restDays}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--accent-blue)]/10 border border-[var(--accent-blue)]/25 p-3">
              <p className="text-[11px] text-[var(--accent-blue)]">Goal Rate</p>
              <p className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
                {monthlyAnalytics.goalAchievementRate}%
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--border-divider)] text-xs text-[var(--text-secondary)]">
            {monthlyAnalytics.previousMonth?.hasData ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  vs. {monthlyAnalytics.previousMonth.monthLabel} (
                  {monthlyAnalytics.previousMonth.totalCompletedTasks} completed,{" "}
                  {monthlyAnalytics.previousMonth.goalAchievementRate}% goal rate)
                </span>
                {monthlyAnalytics.completedDelta !== null && (
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      monthlyAnalytics.completedDelta >= 0
                        ? "text-[var(--accent-green-text)]"
                        : "text-[var(--accent-pink-text)]"
                    }`}
                  >
                    {monthlyAnalytics.completedDelta >= 0 ? (
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowDownRight className="h-3.5 w-3.5" />
                    )}
                    {monthlyAnalytics.completedDelta >= 0 ? "+" : ""}
                    {monthlyAnalytics.completedDelta} tasks
                  </span>
                )}
              </div>
            ) : (
              <span>
                Previous month comparison will appear once historical data for{" "}
                {monthlyAnalytics.previousMonth?.monthLabel} exists.
              </span>
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 3. Subject-wise Productivity Analytics */}
        <Card>
          <CardHeader
            title="Subject-wise Productivity"
            subtitle={`Completed vs. total tasks across subjects (${rangeLabel.toLowerCase()})`}
          />

          {subjectDistribution.length === 0 ? (
            <EmptyState
              compact
              icon={BarChart3}
              title="No subject activity yet"
              description="Create subjects and schedule tasks to compare completion rates across topics."
            />
          ) : (
            <div className="space-y-3.5">
              {subjectDistribution.map((subj) => (
                <div key={subj.subjectId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: subj.color }}
                      />
                      <span className="font-medium text-[var(--text-primary)] truncate">
                        {subj.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 text-[var(--text-secondary)]">
                      <span>
                        {subj.completedCount} / {subj.totalCount} done
                      </span>
                      <span className="font-semibold text-[var(--text-primary)] w-10 text-right">
                        {subj.completionRate}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--surface-track)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${subj.completionRate}%`,
                        backgroundColor: subj.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* 4. Monthly Productivity History & Completion Trend */}
        <Card>
          <CardHeader
            title="Productivity Trend & Monthly History"
            subtitle={`Completed tasks over ${rangeLabel.toLowerCase()}`}
            action={
              activeTrendPoint && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-blue)] bg-[var(--accent-blue)]/12 border border-[var(--accent-blue)]/25 px-2.5 py-1 rounded-full">
                  <TrendingUp className="h-3.5 w-3.5" />
                  {activeTrendPoint.fullLabel}: {activeTrendPoint.completed} done
                </span>
              )
            }
          />

          {trendPoints.every((p) => (p.completed || 0) === 0) &&
          monthlySeries.every((m) => m.completed === 0) ? (
            <EmptyState
              compact
              icon={CheckCircle2}
              title="No completed tasks in this window"
              description="Complete scheduled study tasks to visualize your productivity trend."
            />
          ) : (
            <div className="space-y-5">
              <div className="space-y-2">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full h-36 overflow-visible"
                  role="img"
                  aria-label="Completed tasks trend chart"
                >
                  {[0, 0.5, 1].map((ratio) => {
                    const y = padY + plotH - ratio * plotH;
                    return (
                      <line
                        key={ratio}
                        x1={padX}
                        x2={padX + plotW}
                        y1={y}
                        y2={y}
                        stroke="var(--border-divider)"
                        strokeWidth="1"
                      />
                    );
                  })}

                  {areaPath && (
                    <path
                      d={areaPath}
                      fill="var(--accent-blue)"
                      fillOpacity="0.14"
                    />
                  )}

                  {linePath && (
                    <path
                      d={linePath}
                      fill="none"
                      stroke="var(--accent-blue)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {trendPoints.map((pt, idx) => {
                    const isActive =
                      hoveredTrendIdx === idx ||
                      (hoveredTrendIdx === null && idx === trendPoints.length - 1);
                    return (
                      <circle
                        key={`${pt.label}-${idx}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 5 : 3.5}
                        fill={
                          isActive
                            ? "var(--accent-indigo)"
                            : "var(--accent-blue)"
                        }
                        stroke="var(--surface)"
                        strokeWidth="2"
                        className="cursor-pointer transition-all"
                        onMouseEnter={() => setHoveredTrendIdx(idx)}
                        onFocus={() => setHoveredTrendIdx(idx)}
                      />
                    );
                  })}
                </svg>

                <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] px-2">
                  <span>{trendPoints[0]?.label}</span>
                  {trendPoints.length > 2 && (
                    <span>
                      {trendPoints[Math.floor(trendPoints.length / 2)]?.label}
                    </span>
                  )}
                  <span>{trendPoints[trendPoints.length - 1]?.label}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-divider)]">
                <p className="text-[11px] font-semibold text-[var(--text-secondary)] mb-2">
                  Monthly Completed Tasks
                </p>
                <div
                  className="grid gap-1.5 items-end h-20"
                  style={{
                    gridTemplateColumns: `repeat(${monthlySeries.length}, minmax(0, 1fr))`,
                  }}
                >
                  {monthlySeries.map((month) => {
                    const pct = Math.round((month.completed / monthlyMax) * 100);
                    return (
                      <div
                        key={month.monthKey}
                        className="flex flex-col items-center justify-end h-full gap-1"
                        title={`${month.monthKey}: ${month.completed} completed tasks`}
                      >
                        <div className="w-full max-w-[26px] h-14 bg-[var(--surface-muted)] rounded-lg flex items-end p-0.5 overflow-hidden">
                          <div
                            className="w-full rounded-md transition-all duration-300"
                            style={{
                              height: `${month.completed === 0 ? 6 : Math.max(14, pct)}%`,
                              backgroundColor:
                                month.completed === 0
                                  ? "var(--border-hover)"
                                  : "var(--accent-indigo)",
                            }}
                          />
                        </div>
                        <span className="text-[10px] text-[var(--text-secondary)]">
                          {month.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
