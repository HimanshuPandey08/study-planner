"use client";

import { Calendar, Sparkles } from "lucide-react";
import { formatDisplayDate, getGreetingForHour } from "@/lib/date-utils";
import { useApp } from "@/context/AppProvider";

export function WelcomeSection() {
  const { user, currentHour, todayKey, settings, streakMetrics, dashboardStats } =
    useApp();

  const greeting = getGreetingForHour(currentHour);
  const firstName = user?.name?.trim()?.split(/\s+/)[0] || null;
  const formattedDate = formatDisplayDate(todayKey, settings.dateFormat, {
    includeWeekday: true,
  });

  let subtitle = "Plan your study blocks and keep steady momentum today.";
  if (streakMetrics.goalMet) {
    subtitle = `You have reached today's target of ${streakMetrics.dailyTarget} completed tasks. Great consistency!`;
  } else if (dashboardStats.remainingToday > 0) {
    subtitle = `You have ${dashboardStats.remainingToday} task${
      dashboardStats.remainingToday === 1 ? "" : "s"
    } left on today's schedule. Stay focused and take it one session at a time.`;
  }

  return (
    <section className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 shadow-[var(--card-shadow)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] text-xs font-medium mb-2.5">
          <Calendar className="h-3.5 w-3.5" />
          <span>{formattedDate}</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          {firstName ? `${greeting}, ${firstName}!` : `${greeting}, Welcome back!`}
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
          {subtitle}
        </p>
      </div>

      <div className="shrink-0 flex items-center gap-2.5 self-start sm:self-center px-3.5 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)]">
        <Sparkles className="h-4 w-4 text-[var(--accent-indigo)]" />
        <div className="text-xs">
          <p className="font-semibold text-[var(--text-primary)]">
            {streakMetrics.goalMet ? "Daily Goal Met" : "Daily Target"}
          </p>
          <p className="text-[var(--text-secondary)]">
            {streakMetrics.completedToday} / {streakMetrics.dailyTarget} tasks
          </p>
        </div>
      </div>
    </section>
  );
}
