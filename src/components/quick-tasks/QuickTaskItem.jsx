"use client";

import { CalendarDays, Check, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { PRIORITIES, QUICK_TASK_STATUS } from "@/lib/constants";
import {
  addDays,
  formatDisplayDate,
  toDateKeyInTimezone,
} from "@/lib/date-utils";
import {
  getQuickTaskCategoryMeta,
  getQuickTaskPriorityMeta,
  isQuickTaskDueToday,
  isQuickTaskOverdue,
} from "@/lib/quick-task-utils";
import { Badge } from "@/components/common/Badge";
import { QuickTaskCategoryIcon } from "./QuickTaskCategoryIcon";

export function QuickTaskItem({
  quickTask,
  todayKey,
  dateFormat = "MMM D, YYYY",
  timezone = "Asia/Kolkata",
  onToggle,
  onOpenDetails,
  onEdit,
  onDelete,
}) {
  const isCompleted = quickTask.status === QUICK_TASK_STATUS.COMPLETED;
  const isOverdue = isQuickTaskOverdue(quickTask, todayKey);
  const isDueToday = isQuickTaskDueToday(quickTask, todayKey);
  const isHighPriority = !isCompleted && quickTask.priority === PRIORITIES.HIGH;
  const tomorrowKey = todayKey ? addDays(todayKey, 1) : null;

  const categoryMeta = getQuickTaskCategoryMeta(quickTask.category);
  const priorityMeta = getQuickTaskPriorityMeta(quickTask.priority);

  const dueDateLabel = quickTask.dueDate
    ? quickTask.dueDate === todayKey
      ? "Due today"
      : tomorrowKey && quickTask.dueDate === tomorrowKey
      ? "Due tomorrow"
      : formatDisplayDate(quickTask.dueDate, dateFormat)
    : null;

  const completedDateKey = quickTask.completedAt
    ? toDateKeyInTimezone(quickTask.completedAt, timezone)
    : null;
  const completedLabel = completedDateKey
    ? formatDisplayDate(completedDateKey, dateFormat)
    : null;

  return (
    <div
      className={`rounded-2xl border p-3.5 sm:p-4 transition-all ${
        isCompleted
          ? "bg-[var(--surface-secondary)]/75 border-[var(--border-subtle)]"
          : isOverdue
          ? "bg-[#E5486D]/[0.04] border-[#E5486D]/35 border-l-[3px] border-l-[#E5486D]"
          : isHighPriority
          ? "bg-[var(--surface)] border-[var(--border-subtle)] border-l-[3px] border-l-[#F5A623] hover:border-[var(--border-hover)] shadow-[var(--card-shadow)]"
          : "bg-[var(--surface)] border-[var(--border-subtle)] hover:border-[var(--border-hover)] shadow-[var(--card-shadow)]"
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={isCompleted}
          aria-label={
            isCompleted
              ? `Reopen "${quickTask.title}"`
              : `Complete "${quickTask.title}"`
          }
          onClick={() => onToggle?.(quickTask.id)}
          className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]/50 ${
            isCompleted
              ? "bg-[var(--accent-green)] border-[var(--accent-green)] text-white"
              : "bg-[var(--surface)] border-[var(--border-checkbox)] hover:border-[var(--accent-blue)]"
          }`}
        >
          {isCompleted && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            {onOpenDetails ? (
              <button
                type="button"
                onClick={() => onOpenDetails(quickTask)}
                className="text-left cursor-pointer group"
              >
                <h3
                  className={`text-sm font-semibold leading-snug break-words group-hover:text-[var(--accent-blue)] transition-colors ${
                    isCompleted
                      ? "line-through text-[var(--text-muted)]"
                      : "text-[var(--text-primary)]"
                  }`}
                >
                  {quickTask.title}
                </h3>
              </button>
            ) : (
              <h3
                className={`text-sm font-semibold leading-snug break-words ${
                  isCompleted
                    ? "line-through text-[var(--text-muted)]"
                    : "text-[var(--text-primary)]"
                }`}
              >
                {quickTask.title}
              </h3>
            )}

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {isOverdue && (
                <Badge className="bg-[#E5486D]/12 text-[#C92A4E] dark:text-[#FF8FA3] border-[#E5486D]/28">
                  Overdue
                </Badge>
              )}
              {isDueToday && !isOverdue && (
                <Badge className="bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25">
                  Due Today
                </Badge>
              )}
              <Badge className={priorityMeta.badgeClass}>
                {priorityMeta.label}
              </Badge>
            </div>
          </div>

          {quickTask.description && (
            <p
              className={`mt-1 text-xs leading-relaxed break-words ${
                isCompleted
                  ? "text-[var(--text-muted)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              {quickTask.description}
            </p>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <Badge className={categoryMeta.badgeClass}>
              <QuickTaskCategoryIcon
                category={quickTask.category}
                className="h-3 w-3"
              />
              {categoryMeta.label}
            </Badge>

            {dueDateLabel && (
              <span
                className={`inline-flex items-center gap-1 text-xs ${
                  isOverdue
                    ? "text-[#C92A4E] dark:text-[#FF8FA3] font-medium"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5 opacity-80" />
                {dueDateLabel}
              </span>
            )}

            {isCompleted && completedLabel && (
              <span className="inline-flex items-center gap-1 text-xs text-[var(--accent-green-text)]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-green)]" />
                Completed {completedLabel}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit?.(quickTask)}
            aria-label={`Edit "${quickTask.title}"`}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete?.(quickTask)}
            aria-label={`Delete "${quickTask.title}"`}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent-pink-text)] hover:bg-[var(--accent-pink)]/12 transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
