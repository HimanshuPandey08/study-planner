"use client";

import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Percent,
  Zap,
} from "lucide-react";

export function StatisticsCards({ analytics, rangeLabel }) {
  const cards = [
    {
      label: "Completed Tasks",
      value: analytics.totalCompletedTasks,
      subtext: `Of ${analytics.totalTasksCreated} total (${analytics.totalPendingTasks} pending)`,
      icon: CheckCircle2,
      bg: "bg-[var(--accent-blue)]/12",
      color: "text-[var(--accent-blue)]",
    },
    {
      label: "Total Study Hours",
      value: `${analytics.totalStudyHours}h`,
      subtext: `${analytics.totalStudyMinutes} minutes logged`,
      icon: Clock,
      bg: "bg-[var(--accent-indigo)]/12",
      color: "text-[var(--accent-indigo)]",
    },
    {
      label: "Avg / Productive Day",
      value: analytics.avgTasksPerProductiveDay,
      subtext: "Tasks on productive days",
      icon: Zap,
      bg: "bg-[var(--accent-orange)]/12",
      color: "text-[var(--accent-orange)]",
    },
    {
      label: "Productive Days",
      value: analytics.productiveDays,
      subtext: `In ${rangeLabel.toLowerCase()}`,
      icon: CalendarCheck2,
      bg: "bg-[var(--accent-green)]/12",
      color: "text-[var(--accent-green)]",
    },
    {
      label: "Completion Rate",
      value: `${analytics.completionRate}%`,
      subtext:
        analytics.totalOverdueTasks > 0
          ? `${analytics.totalOverdueTasks} overdue task${
              analytics.totalOverdueTasks === 1 ? "" : "s"
            }`
          : "No overdue tasks",
      icon: Percent,
      bg: "bg-[var(--accent-pink)]/12",
      color: "text-[var(--accent-pink-text)]",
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
