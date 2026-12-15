"use client";

import {
  CalendarClock,
  Check,
  Clock,
  Lock,
  Pencil,
  Trash2,
} from "lucide-react";
import { PRIORITY_META, TASK_STATUS } from "@/lib/constants";
import { formatDisplayDate, formatDuration } from "@/lib/date-utils";
import { Badge } from "@/components/common/Badge";

export function TaskCard({
  task,
  subject,
  todayKey = null,
  dateFormat = "MMM D, YYYY",
  showDate = false,
  showActions = true,
  onToggle,
  onEdit,
  onDelete,
  onReschedule,
}) {
  const isCompleted = task.status === TASK_STATUS.COMPLETED;
  const isPast = Boolean(todayKey && task.scheduledDate < todayKey);
  const isFuture = Boolean(todayKey && task.scheduledDate > todayKey);
  const canToggle = !isPast && !isFuture;
  const priorityMeta = PRIORITY_META[task.priority] || PRIORITY_META.MEDIUM;

  const lockHint = isPast
    ? "Past tasks are locked for completion and editing."
    : isFuture
    ? "Future tasks can only be completed on their scheduled date."
    : "";

  return (
    <div
      className={`group rounded-2xl border p-3.5 sm:p-4 transition-all ${
        isCompleted
          ? "bg-[var(--surface-secondary)]/80 border-[var(--border-subtle)]"
          : isPast
          ? "bg-[var(--surface-secondary)]/50 border-[var(--border-subtle)]"
          : "bg-[var(--surface)] border-[var(--border-subtle)] hover:border-[var(--border-hover)] shadow-[var(--card-shadow)]"
      }`}
    >
      <div className="flex items-start gap-3">
        {canToggle ? (
          <button
            type="button"
            role="checkbox"
            aria-checked={isCompleted}
            aria-label={
              isCompleted
                ? `Mark "${task.title}" as pending`
                : `Mark "${task.title}" as completed`
            }
            onClick={() => onToggle?.(task.id)}
            className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]/50 ${
              isCompleted
                ? "bg-[var(--accent-green)] border-[var(--accent-green)] text-white"
                : "bg-[var(--surface)] border-[var(--border-checkbox)] hover:border-[var(--accent-blue)]"
            }`}
          >
            {isCompleted && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
          </button>
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            title={lockHint}
            aria-label={lockHint}
            className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 opacity-70 cursor-not-allowed ${
              isCompleted
                ? "bg-[var(--accent-green)]/25 border-[var(--accent-green)]/40 text-[var(--accent-green-text)]"
                : "bg-[var(--surface-muted)] border-[var(--border-subtle)] text-[var(--text-muted)]"
            }`}
          >
            {isCompleted ? (
              <Check className="h-3 w-3 stroke-[2.5]" />
            ) : (
              <Lock className="h-3 w-3" />
            )}
          </button>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3
              className={`text-sm font-semibold leading-snug break-words ${
                isCompleted
                  ? "line-through text-[var(--text-muted)]"
                  : isPast
                  ? "text-[var(--text-secondary)]"
                  : "text-[var(--text-primary)]"
              }`}
            >
              {task.title}
            </h3>

            <div className="flex items-center gap-1.5 shrink-0">
              {isPast && (
                <Badge className="bg-[var(--surface-muted)] text-[var(--text-muted)] border-[var(--border-subtle)]">
                  <Lock className="h-2.5 w-2.5" />
                  Past
                </Badge>
              )}
              {isFuture && (
                <Badge className="bg-[var(--accent-blue)]/10 text-[var(--accent-blue)] border-[var(--accent-blue)]/25">
                  Upcoming
                </Badge>
              )}
              <Badge
                className={
                  isCompleted
                    ? "bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25"
                    : "bg-[var(--accent-indigo)]/12 text-[var(--accent-indigo)] border-[var(--accent-indigo)]/25"
                }
              >
                {isCompleted ? "Completed" : "Pending"}
              </Badge>
            </div>
          </div>

          {task.description && (
            <p
              className={`mt-1 text-xs leading-relaxed ${
                isCompleted
                  ? "text-[var(--text-muted)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              {task.description}
            </p>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {subject && (
              <Badge
                dotColor={subject.color}
                className="bg-[var(--surface-secondary)] text-[var(--text-primary)] border-[var(--border-subtle)]"
              >
                {subject.name}
              </Badge>
            )}

            <Badge className={priorityMeta.badgeClass}>
              {priorityMeta.label} Priority
            </Badge>

            <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
              <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              {formatDuration(task.estimatedMinutes)}
            </span>

            {showDate && (
              <span className="text-xs text-[var(--text-secondary)]">
                • {formatDisplayDate(task.scheduledDate, dateFormat)}
              </span>
            )}
          </div>

          {!canToggle && (
            <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
              {lockHint}
            </p>
          )}

          {task.notes && (
            <p className="mt-2 text-xs text-[var(--text-secondary)] bg-[var(--surface-secondary)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5">
              <span className="font-medium text-[var(--text-primary)]">
                Note:
              </span>{" "}
              {task.notes}
            </p>
          )}

          {showActions && (
            <div className="mt-3 pt-2.5 border-t border-[var(--border-divider)] flex flex-wrap items-center gap-1.5">
              {onEdit && !isPast && (
                <button
                  type="button"
                  onClick={() => onEdit(task)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
              )}

              {onReschedule && !isPast && !isCompleted && (
                <button
                  type="button"
                  onClick={() => onReschedule(task)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[var(--accent-blue)] hover:bg-[var(--accent-blue)]/12 transition-colors cursor-pointer"
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  Reschedule
                </button>
              )}

              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(task)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[var(--accent-pink-text)] hover:bg-[var(--accent-pink)]/12 transition-colors cursor-pointer ml-auto"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
