"use client";

import { CheckCircle2, Clock, ListTodo, TrendingUp } from "lucide-react";
import { useApp } from "@/context/AppProvider";

export function OverviewCards() {
  const { dashboardStats } = useApp();
  const { totalToday, completedTodayScheduled, remainingToday, completionRate } =
    dashboardStats;

  const cards = [
    {
      label: "Total Tasks Today",
      value: totalToday,
      description:
        totalToday === 0
          ? "No sessions scheduled today"
          : "Scheduled for today",
      icon: ListTodo,
      accentBg: "bg-[#4F7DF3]/12",
      accentText: "text-[#4F7DF3]",
      borderAccent: "border-t-[#4F7DF3]",
    },
    {
      label: "Completed Tasks",
      value: completedTodayScheduled,
      description:
        completedTodayScheduled > 0
          ? "Finished from today's plan"
          : "Check off tasks as you finish",
      icon: CheckCircle2,
      accentBg: "bg-[#34B67A]/12",
      accentText: "text-[#34B67A]",
      borderAccent: "border-t-[#34B67A]",
    },
    {
      label: "Remaining Tasks",
      value: remainingToday,
      description:
        remainingToday === 0 && totalToday > 0
          ? "All today's tasks complete"
          : "Pending on today's schedule",
      icon: Clock,
      accentBg: "bg-[#F5A623]/12",
      accentText: "text-[#F5A623]",
      borderAccent: "border-t-[#F5A623]",
    },
    {
      label: "Daily Completion",
      value: `${completionRate}%`,
      description:
        totalToday > 0
          ? `${completedTodayScheduled} of ${totalToday} scheduled done`
          : "Add a task to track rate",
      icon: TrendingUp,
      accentBg: "bg-[#6366F1]/12",
      accentText: "text-[#6366F1]",
      borderAccent: "border-t-[#6366F1]",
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
              className={`bg-white border border-[#E9ECF3] border-t-2 ${card.borderAccent} rounded-2xl p-4 sm:p-5 shadow-[0_1px_3px_rgba(32,37,56,0.04)]`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#788197]">
                    {card.label}
                  </p>
                  <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#202538] tracking-tight">
                    {card.value}
                  </p>
                </div>
                <div
                  className={`h-10 w-10 rounded-xl ${card.accentBg} ${card.accentText} flex items-center justify-center shrink-0`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-2.5 text-xs text-[#788197]">{card.description}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
