"use client";

import { useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { QUICK_TASK_STATUS } from "@/lib/constants";
import { formatDisplayDate, toDateKeyInTimezone } from "@/lib/date-utils";
import {
  getQuickTaskCategoryMeta,
  getQuickTaskPriorityMeta,
  isQuickTaskDueToday,
  isQuickTaskOverdue,
} from "@/lib/quick-task-utils";
import { useApp } from "@/context/AppProvider";
import { Modal } from "@/components/common/Modal";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { QuickTaskCategoryIcon } from "./QuickTaskCategoryIcon";
import { DeleteQuickTaskDialog } from "./DeleteQuickTaskDialog";

export function QuickTaskDetailsModal() {
  const {
    viewingQuickTask,
    closeQuickTaskDetails,
    openQuickTaskModal,
    toggleQuickTaskStatus,
    deleteQuickTask,
    todayKey,
    settings,
  } = useApp();

  const [toggling, setToggling] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  if (!viewingQuickTask) return null;

  const isCompleted = viewingQuickTask.status === QUICK_TASK_STATUS.COMPLETED;
  const overdue = isQuickTaskOverdue(viewingQuickTask, todayKey);
  const dueToday = isQuickTaskDueToday(viewingQuickTask, todayKey);

  const catMeta = getQuickTaskCategoryMeta(viewingQuickTask.category);
  const prioMeta = getQuickTaskPriorityMeta(viewingQuickTask.priority);

  const formattedDue = formatDisplayDate(
    viewingQuickTask.dueDate,
    settings.dateFormat,
    { includeWeekday: true }
  );

  const completedKey = viewingQuickTask.completedAt
    ? toDateKeyInTimezone(viewingQuickTask.completedAt, settings.timezone)
    : null;
  const completedLabel = completedKey
    ? formatDisplayDate(completedKey, settings.dateFormat)
    : null;

  const statusBadge = isCompleted
    ? {
        label: "Completed",
        className:
          "bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/28",
      }
    : overdue
    ? {
        label: "Overdue",
        className:
          "bg-[#E5486D]/12 text-[#C92A4E] dark:text-[#FF8FA3] border-[#E5486D]/28",
      }
    : dueToday
    ? {
        label: "Due Today",
        className:
          "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25",
      }
    : {
        label: "Upcoming",
        className:
          "bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
      };

  const handleToggle = async () => {
    if (toggling) return;
    setToggling(true);
    try {
      await toggleQuickTaskStatus(viewingQuickTask.id);
    } finally {
      setToggling(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={Boolean(viewingQuickTask) && !confirmDeleteOpen}
        onClose={closeQuickTaskDetails}
        title="Quick Task Details"
        subtitle="Personal to-do item — separate from academic study tasks and streaks."
        maxWidth="max-w-lg"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge className={catMeta.badgeClass}>
                <QuickTaskCategoryIcon
                  category={viewingQuickTask.category}
                  className="h-3.5 w-3.5"
                />
                {catMeta.label}
              </Badge>

              <Badge className={prioMeta.badgeClass}>
                {prioMeta.label} Priority
              </Badge>
            </div>

            <Badge className={statusBadge.className}>{statusBadge.label}</Badge>
          </div>

          <h3
            className={`text-lg font-bold tracking-tight break-words ${
              isCompleted
                ? "line-through text-[var(--text-muted)]"
                : "text-[var(--text-primary)]"
            }`}
          >
            {viewingQuickTask.title}
          </h3>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/75 p-3.5 space-y-2 text-xs">
            <div className="flex items-center gap-2.5 text-[var(--text-primary)]">
              <CalendarDays className="h-4 w-4 text-[var(--accent-blue)] shrink-0" />
              <div>
                <p className="font-semibold">Due: {formattedDue}</p>
                {overdue && (
                  <p className="text-[11px] text-[#C92A4E] dark:text-[#FF8FA3]">
                    Past due date
                  </p>
                )}
              </div>
            </div>

            {isCompleted && completedLabel && (
              <div className="flex items-center gap-2.5 text-[var(--accent-green-text)]">
                <CheckCircle2 className="h-4 w-4 text-[var(--accent-green)] shrink-0" />
                <span>Completed on {completedLabel}</span>
              </div>
            )}
          </div>

          {viewingQuickTask.description && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                Notes &amp; Details
              </p>
              <p className="text-sm text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed break-words">
                {viewingQuickTask.description}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant={isCompleted ? "secondary" : "primary"}
                onClick={handleToggle}
                disabled={toggling}
              >
                {isCompleted ? (
                  <>
                    <RotateCcw className="h-3.5 w-3.5" />
                    {toggling ? "Updating..." : "Reopen"}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {toggling ? "Updating..." : "Mark Completed"}
                  </>
                )}
              </Button>

              <Button
                size="sm"
                variant="secondary"
                onClick={() => openQuickTaskModal({ quickTask: viewingQuickTask })}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
            </div>

            <Button
              size="sm"
              variant="danger"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      <DeleteQuickTaskDialog
        quickTask={viewingQuickTask}
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={async () => {
          await deleteQuickTask(viewingQuickTask.id);
          setConfirmDeleteOpen(false);
        }}
      />
    </>
  );
}
