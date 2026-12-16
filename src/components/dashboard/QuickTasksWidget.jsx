"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ListChecks,
  Plus,
} from "lucide-react";
import { PRIORITIES } from "@/lib/constants";
import { addDays, formatDisplayDate } from "@/lib/date-utils";
import {
  getDashboardQuickTasks,
  getQuickTaskCategoryMeta,
  getQuickTaskPriorityMeta,
  isQuickTaskDueToday,
  isQuickTaskOverdue,
} from "@/lib/quick-task-utils";
import { useApp } from "@/context/AppProvider";
import { Card, CardHeader } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { QuickTaskCategoryIcon } from "@/components/quick-tasks/QuickTaskCategoryIcon";

export function QuickTasksWidget() {
  const {
    quickTasks,
    todayKey,
    settings,
    openQuickTaskModal,
    openQuickTaskDetails,
    toggleQuickTaskStatus,
  } = useApp();

  const tomorrowKey = todayKey ? addDays(todayKey, 1) : null;

  const { pendingCount, overdueCount, items } = useMemo(
    () => getDashboardQuickTasks(quickTasks, todayKey, 5),
    [quickTasks, todayKey]
  );

  const getDueDisplay = (item) => {
    if (!item.dueDate) return null;
    const formatted = formatDisplayDate(item.dueDate, settings.dateFormat);
    if (isQuickTaskOverdue(item, todayKey)) {
      return {
        label: `Overdue · ${formatted}`,
        className:
          "bg-[#E5486D]/12 text-[#C92A4E] dark:text-[#FF8FA3] border-[#E5486D]/28",
      };
    }
    if (isQuickTaskDueToday(item, todayKey)) {
      return {
        label: "Due Today",
        className:
          "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25",
      };
    }
    if (tomorrowKey && item.dueDate === tomorrowKey) {
      return {
        label: "Tomorrow",
        className:
          "bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
      };
    }
    return {
      label: formatted,
      className:
        "bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
    };
  };

  return (
    <Card>
      <CardHeader
        title="Quick Tasks"
        subtitle={
          pendingCount === 0
            ? "Personal reminders and errands clear"
            : `${pendingCount} pending${
                overdueCount > 0 ? ` • ${overdueCount} overdue` : ""
              } — separate from study goals`
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => openQuickTaskModal({ defaultDate: todayKey })}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Quick Task
            </Button>
            <Link
              href="/quick-tasks"
              className="inline-flex items-center gap-1 h-8 px-3 rounded-xl text-xs font-medium text-[var(--accent-blue)] hover:bg-[var(--accent-blue)]/12 transition-colors"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          compact
          icon={ListChecks}
          title="No pending quick tasks"
          description="Keep everyday errands, calls, and bills organized without affecting your study streaks."
          action={
            <Button
              size="sm"
              onClick={() => openQuickTaskModal({ defaultDate: todayKey })}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Quick Task
            </Button>
          }
        />
      ) : (
        <div className="divide-y divide-[var(--border-divider)]">
          {items.map((item) => {
            const overdue = isQuickTaskOverdue(item, todayKey);
            const isHigh = item.priority === PRIORITIES.HIGH;
            const prioMeta = getQuickTaskPriorityMeta(item.priority);
            const catMeta = getQuickTaskCategoryMeta(item.category);
            const dueDisplay = getDueDisplay(item);

            return (
              <div
                key={item.id}
                className={`py-2.5 first:pt-1 last:pb-1 flex items-start gap-3 ${
                  overdue
                    ? "border-l-2 border-l-[#E5486D] pl-2.5 -ml-0.5 rounded-r-xl bg-[#E5486D]/[0.03]"
                    : isHigh
                    ? "border-l-2 border-l-[#F5A623] pl-2.5 -ml-0.5"
                    : ""
                }`}
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={false}
                  aria-label={`Complete quick task "${item.title}"`}
                  onClick={() => toggleQuickTaskStatus(item.id)}
                  className="mt-0.5 h-5 w-5 rounded-md border border-[var(--border-checkbox)] bg-[var(--surface)] hover:border-[var(--accent-blue)] flex items-center justify-center shrink-0 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]/50"
                >
                  <Check className="h-3.5 w-3.5 text-[var(--accent-blue)] opacity-0 group-hover:opacity-60" />
                </button>

                <button
                  type="button"
                  onClick={() => openQuickTaskDetails(item)}
                  className="min-w-0 flex-1 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer group"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: prioMeta.dotColor }}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-blue)] transition-colors truncate">
                      {item.title}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Badge className={`${catMeta.badgeClass} text-[11px]`}>
                      <QuickTaskCategoryIcon
                        category={item.category}
                        className="h-3 w-3"
                      />
                      {catMeta.label}
                    </Badge>

                    <Badge className={`${prioMeta.badgeClass} text-[11px]`}>
                      {prioMeta.label}
                    </Badge>

                    {dueDisplay && (
                      <Badge className={`${dueDisplay.className} text-[11px]`}>
                        <CalendarDays className="h-3 w-3" />
                        {dueDisplay.label}
                      </Badge>
                    )}
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
