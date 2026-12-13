"use client";

import {
  CalendarClock,
  Check,
  Clock,
  Pencil,
  Trash2,
} from "lucide-react";
import { PRIORITY_META, TASK_STATUS } from "@/lib/constants";
import { formatDisplayDate, formatDuration } from "@/lib/date-utils";
import { Badge } from "@/components/common/Badge";

export function TaskCard({
  task,
  subject,
  dateFormat = "MMM D, YYYY",
  showDate = false,
  showActions = true,
  onToggle,
  onEdit,
  onDelete,
  onReschedule,
}) {
  const isCompleted = task.status === TASK_STATUS.COMPLETED;
  const priorityMeta = PRIORITY_META[task.priority] || PRIORITY_META.MEDIUM;

  return (
    <div
      className={`group rounded-2xl border p-3.5 sm:p-4 transition-all ${
        isCompleted
          ? "bg-[#F7F8FC]/80 border-[#E9ECF3]"
          : "bg-white border-[#E9ECF3] hover:border-[#D3DAF0] shadow-[0_1px_2px_rgba(32,37,56,0.03)]"
      }`}
    >
      <div className="flex items-start gap-3">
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
          className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F7DF3]/50 ${
            isCompleted
              ? "bg-[#34B67A] border-[#34B67A] text-white"
              : "bg-white border-[#CFD6E6] hover:border-[#4F7DF3]"
          }`}
        >
          {isCompleted && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3
              className={`text-sm font-semibold leading-snug break-words ${
                isCompleted
                  ? "line-through text-[#A0A7B5]"
                  : "text-[#202538]"
              }`}
            >
              {task.title}
            </h3>

            <Badge
              className={
                isCompleted
                  ? "bg-[#34B67A]/12 text-[#238D5C] border-[#34B67A]/25"
                  : "bg-[#6366F1]/10 text-[#4F52C9] border-[#6366F1]/20"
              }
            >
              {isCompleted ? "Completed" : "Pending"}
            </Badge>
          </div>

          {task.description && (
            <p
              className={`mt-1 text-xs leading-relaxed ${
                isCompleted ? "text-[#A0A7B5]" : "text-[#788197]"
              }`}
            >
              {task.description}
            </p>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {subject && (
              <Badge
                dotColor={subject.color}
                className="bg-[#F7F8FC] text-[#202538] border-[#E9ECF3]"
              >
                {subject.name}
              </Badge>
            )}

            <Badge className={priorityMeta.badgeClass}>
              {priorityMeta.label} Priority
            </Badge>

            <span className="inline-flex items-center gap-1 text-xs text-[#788197]">
              <Clock className="h-3.5 w-3.5 text-[#A0A7B5]" />
              {formatDuration(task.estimatedMinutes)}
            </span>

            {showDate && (
              <span className="text-xs text-[#788197]">
                • {formatDisplayDate(task.scheduledDate, dateFormat)}
              </span>
            )}
          </div>

          {task.notes && (
            <p className="mt-2 text-xs text-[#788197] bg-[#F7F8FC] border border-[#E9ECF3] rounded-lg px-2.5 py-1.5">
              <span className="font-medium text-[#202538]">Note:</span>{" "}
              {task.notes}
            </p>
          )}

          {showActions && (
            <div className="mt-3 pt-2.5 border-t border-[#F1F4FA] flex flex-wrap items-center gap-1.5">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(task)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[#788197] hover:text-[#202538] hover:bg-[#F7F8FC] transition-colors cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
              )}

              {onReschedule && !isCompleted && (
                <button
                  type="button"
                  onClick={() => onReschedule(task)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[#4F7DF3] hover:bg-[#4F7DF3]/10 transition-colors cursor-pointer"
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  Reschedule
                </button>
              )}

              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(task)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[#C84B7F] hover:bg-[#EC78A8]/12 transition-colors cursor-pointer ml-auto"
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
