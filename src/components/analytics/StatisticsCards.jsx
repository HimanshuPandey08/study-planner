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
      subtext: `In ${rangeLabel.toLowerCase()}`,
      icon: CheckCircle2,
      bg: "bg-[#4F7DF3]/12",
      color: "text-[#4F7DF3]",
    },
    {
      label: "Total Study Hours",
      value: `${analytics.totalStudyHours}h`,
      subtext: `${analytics.totalStudyMinutes} minutes logged`,
      icon: Clock,
      bg: "bg-[#6366F1]/12",
      color: "text-[#6366F1]",
    },
    {
      label: "Avg / Productive Day",
      value: analytics.avgTasksPerProductiveDay,
      subtext: "Tasks on productive days",
      icon: Zap,
      bg: "bg-[#F5A623]/12",
      color: "text-[#F5A623]",
    },
    {
      label: "Productive Days",
      value: analytics.productiveDays,
      subtext: `In ${rangeLabel.toLowerCase()}`,
      icon: CalendarCheck2,
      bg: "bg-[#34B67A]/12",
      color: "text-[#34B67A]",
    },
    {
      label: "Completion Rate",
      value: `${analytics.completionRate}%`,
      subtext: "Of scheduled tasks to date",
      icon: Percent,
      bg: "bg-[#EC78A8]/12",
      color: "text-[#C84B7F]",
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
              className="bg-white border border-[#E9ECF3] rounded-2xl p-4 shadow-[0_1px_3px_rgba(32,37,56,0.04)]"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-[#788197]">
                  {card.label}
                </p>
                <div
                  className={`h-8 w-8 rounded-lg ${card.bg} ${card.color} flex items-center justify-center shrink-0`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#202538] tracking-tight">
                {card.value}
              </p>
              <p className="mt-1 text-[11px] text-[#788197]">{card.subtext}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
