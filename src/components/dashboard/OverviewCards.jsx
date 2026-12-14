"use client";

import { CheckCircle2, Clock, ListTodo, TrendingUp } from "lucide-react";
import { useApp } from "@/context/AppProvider";

export function OverviewCards() {
  const { dashboardStats } = useApp();
  const {
    totalToday,
    completedTodayScheduled,
    remainingToday,
    completionRate,
    overdueCount,
  } = dashboardStats;

  const cards = [
    {
      label: "Total Tasks Today",
      value: totalToday,
      description:
        totalToday === 0
          ? "No sessions scheduled today"
          : "Scheduled for today",
      icon: ListTodo,
      accentBg: "bg-[var(--accent-blue)]/12",
      accentText: "text-[var(--accent-blue)]",
      borderAccent: "border-t-[var(--accent-blue)]",
    },
    {
      label: "Completed Tasks",
      value: completedTodayScheduled,
      description:
        completedTodayScheduled > 0
          ? "Finished from today's plan"
          : "Check off tasks as you finish",
      icon: CheckCircle2,
      accentBg: "bg-[var(--accent-green)]/12",
      accentText: "text-[var(--accent-green)]",
      borderAccent: "border-t-[var(--accent-green)]",
    },
    {
      label: "Remaining Tasks",
      value: remainingToday,
      description:
        overdueCount > 0
          ? `${overdueCount} overdue task${overdueCount === 1 ? "" : "s"} overall`
          : remainingToday === 0 && totalToday > 0
          ? "All today's tasks complete"
          : "Pending on today's schedule",
      icon: Clock,
      accentBg: "bg-[var(--accent-orange)]/12",
      accentText: "text-[var(--accent-orange)]",
      borderAccent: "border-t-[var(--accent-orange)]",
    },
    {
      label: "Daily Completion",
      value: `${completionRate}%`,
      description:
        totalToday > 0
          ? `${completedTodayScheduled} of ${totalToday} scheduled done`
          : "Add a task to track rate",
      icon: TrendingUp,
      accentBg: "bg-[var(--accent-indigo)]/12",
      accentText: "text-[var(--accent-indigo)]",
      borderAccent: "border-t-[var(--accent-indigo)]",
    },
  ];

  return (
    <section aria-label="Today overview statistics">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`bg-[var(--surface)] border border-[var(--border-subtle)] border-t-2 ${card.borderAccent} rounded-2xl p-4 sm:p-5 shadow-[var(--card-shadow)]`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    {card.label}
                  </p>
                  <p className="mt-2 text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
                    {card.value}
                  </p>
                </div>
                <div
                  className={`h-10 w-10 rounded-xl ${card.accentBg} ${card.accentText} flex items-center justify-center shrink-0`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-2.5 text-xs text-[var(--text-secondary)]">
                {card.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
