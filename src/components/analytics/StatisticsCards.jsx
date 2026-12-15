"use client";

import {
  CalendarCheck2,
  CheckCircle2,
  Coffee,
  ListTodo,
  Percent,
  Target,
} from "lucide-react";

export function StatisticsCards({ analytics, rangeLabel }) {
  const cards = [
    {
      label: "Completed Tasks",
      value: analytics.totalCompletedTasks,
      subtext: `In ${rangeLabel.toLowerCase()}`,
      icon: CheckCircle2,
      bg: "bg-[var(--accent-blue)]/12",
      color: "text-[var(--accent-blue)]",
    },
    {
      label: "Scheduled Tasks",
      value: analytics.totalScheduledTasks,
      subtext: `${analytics.totalPendingTasks} pending overall`,
      icon: ListTodo,
      bg: "bg-[var(--accent-indigo)]/12",
      color: "text-[var(--accent-indigo)]",
    },
    {
      label: "Daily Goal Rate",
      value: `${analytics.dailyGoalAchievementRate}%`,
      subtext: `${analytics.productiveDays} achieved • ${analytics.missedDays} missed`,
      icon: Target,
      bg: "bg-[var(--accent-green)]/12",
      color: "text-[var(--accent-green)]",
    },
    {
      label: "Task Completion Rate",
      value: `${analytics.completionRate}%`,
      subtext:
        analytics.totalOverdueTasks > 0
          ? `${analytics.totalOverdueTasks} overdue`
          : "Due scheduled tasks",
      icon: Percent,
      bg: "bg-[var(--accent-orange)]/12",
      color: "text-[var(--accent-orange)]",
    },
    {
      label: "Rest Days",
      value: analytics.restDaysCount,
      subtext: `${analytics.avgTasksPerProductiveDay} avg tasks on productive days`,
      icon: analytics.restDaysCount > 0 ? Coffee : CalendarCheck2,
      bg: "bg-[var(--accent-purple)]/15",
      color: "text-[var(--accent-indigo)]",
    },
  ];

  return (
    <section aria-label="Study statistics summary">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-[var(--card-shadow)]"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  {card.label}
                </p>
                <div
                  className={`h-8 w-8 rounded-lg ${card.bg} ${card.color} flex items-center justify-center shrink-0`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                {card.value}
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                {card.subtext}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
