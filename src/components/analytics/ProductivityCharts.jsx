"use client";

import { useState } from "react";
import { BarChart3 } from "lucide-react";
import { formatDuration } from "@/lib/date-utils";
import { Card, CardHeader } from "@/components/common/Card";
import { EmptyState } from "@/components/common/EmptyState";

export function ProductivityCharts({ analytics, dailyTarget, rangeLabel }) {
  const {
    last7DaysSeries,
    monthlySeries,
    subjectDistribution,
    durationTrend,
  } = analytics;

  const [hoveredTrendIdx, setHoveredTrendIdx] = useState(null);

  const weeklyMax = Math.max(
    dailyTarget,
    ...last7DaysSeries.map((d) => d.completed),
    1
  );
  const monthlyMax = Math.max(
    ...monthlySeries.map((m) => m.completed),
    1
  );

  // SVG Study Duration Trend geometry
  const svgW = 520;
  const svgH = 180;
  const padX = 24;
  const padY = 20;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;
  const maxTrendMins = Math.max(...durationTrend.map((p) => p.minutes), 60);

  const trendPoints = durationTrend.map((point, idx) => {
    const x =
      durationTrend.length === 1
        ? padX + plotW / 2
        : padX + (idx / (durationTrend.length - 1)) * plotW;
    const y = padY + plotH - (point.minutes / maxTrendMins) * plotH;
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
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Weekly Completed Tasks Chart */}
      <Card>
        <CardHeader
          title="Weekly Completed Tasks"
          subtitle={`Last 7 days • Target: ${dailyTarget}/day`}
        />

        <div className="grid grid-cols-7 gap-2 items-end h-44 pt-3">
          {last7DaysSeries.map((day) => {
            const pct = Math.round((day.completed / weeklyMax) * 100);
            const hit = day.completed >= dailyTarget;
            return (
              <div
                key={day.dateKey}
                className="flex flex-col items-center justify-end h-full gap-1.5"
                title={`${day.fullLabel}: ${day.completed} tasks (${formatDuration(
                  day.minutes
                )})`}
              >
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {day.completed}
                </span>
                <div className="w-full max-w-[38px] h-28 bg-[var(--surface-muted)] rounded-xl flex items-end p-0.5 overflow-hidden">
                  <div
                    className="w-full rounded-lg transition-all duration-300"
                    style={{
                      height: `${day.completed === 0 ? 4 : Math.max(12, pct)}%`,
                      backgroundColor:
                        day.completed === 0
                          ? "var(--border-hover)"
                          : hit
                          ? "var(--accent-green)"
                          : "var(--accent-blue)",
                    }}
                  />
                </div>
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 2. Monthly Completed Tasks Chart */}
      <Card>
        <CardHeader
          title="Monthly Completed Tasks"
          subtitle={`Completed tasks by month (${rangeLabel.toLowerCase()})`}
        />

        <div
          className="grid gap-2 items-end h-44 pt-3"
          style={{
            gridTemplateColumns: `repeat(${monthlySeries.length}, minmax(0, 1fr))`,
          }}
        >
          {monthlySeries.map((month) => {
            const pct = Math.round((month.completed / monthlyMax) * 100);
            return (
              <div
                key={month.monthKey}
                className="flex flex-col items-center justify-end h-full gap-1.5"
                title={`${month.monthKey}: ${month.completed} tasks (${formatDuration(
                  month.minutes
                )})`}
              >
                <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                  {month.completed}
                </span>
                <div className="w-full max-w-[32px] h-28 bg-[var(--surface-muted)] rounded-xl flex items-end p-0.5 overflow-hidden">
                  <div
                    className="w-full rounded-lg transition-all duration-300"
                    style={{
                      height: `${month.completed === 0 ? 4 : Math.max(10, pct)}%`,
                      backgroundColor:
                        month.completed === 0
                          ? "var(--border-hover)"
                          : "var(--accent-indigo)",
                    }}
                  />
                </div>
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {month.label}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 3. Subject-wise Study Distribution */}
      <Card>
        <CardHeader
          title="Subject-wise Study Distribution"
          subtitle={`Share of study time in ${rangeLabel.toLowerCase()}`}
        />

        {subjectDistribution.every((s) => s.minutes === 0) ? (
          <EmptyState
            compact
            icon={BarChart3}
            title="No completed study sessions"
            description="Complete tasks in this period to view subject-wise study distribution."
          />
        ) : (
          <div className="space-y-4">
            {/* Stacked distribution bar */}
            <div className="h-3.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden flex">
              {subjectDistribution
                .filter((s) => s.minutes > 0)
                .map((subj) => (
                  <div
                    key={subj.subjectId}
                    style={{
                      width: `${Math.max(3, subj.sharePercent)}%`,
                      backgroundColor: subj.color,
                    }}
                    title={`${subj.name}: ${subj.sharePercent}% (${formatDuration(
                      subj.minutes
                    )})`}
                  />
                ))}
            </div>

            <div className="space-y-2.5">
              {subjectDistribution.map((subj) => (
                <div
                  key={subj.subjectId}
                  className="flex items-center justify-between gap-3 text-xs"
                >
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
                      {subj.completedCount} task
                      {subj.completedCount === 1 ? "" : "s"}
                    </span>
                    <span className="font-semibold text-[var(--text-primary)] w-14 text-right">
                      {formatDuration(subj.minutes)}
                    </span>
                    <span className="w-9 text-right font-medium">
                      {subj.sharePercent}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* 4. Study Duration Trend */}
      <Card>
        <CardHeader
          title="Study Duration Trend"
          subtitle={`Total logged study time in ${rangeLabel.toLowerCase()}`}
          action={
            activeTrendPoint && (
              <span className="text-xs font-semibold text-[var(--accent-blue)] bg-[var(--accent-blue)]/12 border border-[var(--accent-blue)]/25 px-2.5 py-1 rounded-full">
                {activeTrendPoint.fullLabel}:{" "}
                {formatDuration(activeTrendPoint.minutes)}
              </span>
            )
          }
        />

        {trendPoints.length === 0 ? (
          <EmptyState
            compact
            icon={BarChart3}
            title="No duration data yet"
            description="Complete study tasks to chart your duration trend."
          />
        ) : (
          <div className="space-y-2">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-44 overflow-visible"
              role="img"
              aria-label="Study duration trend chart"
            >
              {/* Horizontal reference lines */}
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

              {/* Area fill */}
              {areaPath && (
                <path
                  d={areaPath}
                  fill="var(--accent-blue)"
                  fillOpacity="0.14"
                />
              )}

              {/* Line */}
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

              {/* Interactive points */}
              {trendPoints.map((pt, idx) => {
                const isActive =
                  hoveredTrendIdx === idx ||
                  (hoveredTrendIdx === null && idx === trendPoints.length - 1);
                return (
                  <g key={`${pt.label}-${idx}`}>
                    <circle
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
                  </g>
                );
              })}
            </svg>

            {/* X-axis summary labels */}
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
        )}
      </Card>
    </div>
  );
}
