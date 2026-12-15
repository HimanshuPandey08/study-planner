"use client";

import Link from "next/link";
import {
  Award,
  CalendarCheck2,
  Coffee,
  Flame,
  Settings2,
  Target,
} from "lucide-react";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";

export function StreakCard({ streakMetrics }) {
  const {
    currentStreak,
    longestStreak,
    totalProductiveDays,
    dailyTarget,
    completedToday,
    goalMet,
    isTodayRestDay,
    todayRestInfo,
  } = streakMetrics;

  const items = [
    {
      label: "Current Streak",
      value: `${currentStreak} day${currentStreak === 1 ? "" : "s"}`,
      subtext: isTodayRestDay
        ? "Protected by scheduled rest day"
        : goalMet
        ? "Today counts toward your streak"
        : `Complete ${Math.max(0, dailyTarget - completedToday)} more today`,
      icon: Flame,
      bg: "bg-[var(--accent-orange)]/12",
      color: "text-[var(--accent-orange)]",
    },
    {
      label: "Longest Streak",
      value: `${longestStreak} day${longestStreak === 1 ? "" : "s"}`,
      subtext: "Personal best consecutive run",
      icon: Award,
      bg: "bg-[var(--accent-purple)]/15",
      color: "text-[var(--accent-indigo)]",
    },
    {
      label: "Total Productive Days",
      value: totalProductiveDays,
      subtext: "Days meeting their daily target",
      icon: CalendarCheck2,
      bg: "bg-[var(--accent-green)]/12",
      color: "text-[var(--accent-green)]",
    },
    {
      label: "Daily Task Target",
      value: `${dailyTarget} task${dailyTarget === 1 ? "" : "s"}`,
      subtext: (
        <Link
          href="/settings"
          className="inline-flex items-center gap-1 text-[var(--accent-blue)] font-medium hover:underline"
        >
          <Settings2 className="h-3 w-3" />
          Configure goals & rest days
        </Link>
      ),
      icon: Target,
      bg: "bg-[var(--accent-blue)]/12",
      color: "text-[var(--accent-blue)]",
    },
  ];

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Productivity Streaks
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Tracked by local completion dates • Scheduled rest days pause goals without breaking streaks
          </p>
        </div>
        {isTodayRestDay && (
          <Badge className="bg-[var(--accent-purple)]/15 text-[var(--accent-indigo)] border-[var(--accent-purple)]/30">
            <Coffee className="h-3 w-3" />
            Rest Day Today{todayRestInfo?.reason ? `: ${todayRestInfo.reason}` : ""}
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/70 p-4 flex items-start gap-3"
            >
              <div
                className={`h-10 w-10 rounded-xl ${item.bg} ${item.color} flex items-center justify-center shrink-0`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  {item.label}
                </p>
                <p className="text-xl font-bold text-[var(--text-primary)] mt-0.5">
                  {item.value}
                </p>
                <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                  {item.subtext}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
