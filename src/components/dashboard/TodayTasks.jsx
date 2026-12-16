"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarPlus,
  Check,
  Clock,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { PRIORITY_META, TASK_STATUS } from "@/lib/constants";
import { formatDuration } from "@/lib/date-utils";
import { useApp } from "@/context/AppProvider";
import { Card, CardHeader } from "@/components/common/Card";
import { Button } from "@/components/common/Button";
import { Badge } from "@/components/common/Badge";
import { EmptyState } from "@/components/common/EmptyState";
import { DeleteTaskDialog } from "@/components/tasks/DeleteTaskDialog";

export function TodayTasks() {
  const {
    todayKey,
    dashboardStats,
    subjectMap,
    toggleTaskStatus,
    deleteTask,
    openTaskModal,
  } = useApp();

  const [deletingTask, setDeletingTask] = useState(null);
  const { todayTasks, completedTodayScheduled, remainingToday } = dashboardStats;

  return (
    <Card>
      <CardHeader
        title="Today's Study Schedule"
        subtitle={
          todayTasks.length > 0
            ? `${completedTodayScheduled} completed • ${remainingToday} remaining of ${todayTasks.length} scheduled today`
            : "Your daily study plan"
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => openTaskModal({ defaultDate: todayKey })}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Task
            </Button>
            <Link
              href="/planner"
              className="inline-flex items-center gap-1 h-8 px-3 rounded-xl text-xs font-medium text-[var(--accent-blue)] hover:bg-[var(--accent-blue)]/12 transition-colors"
            >
              View All Tasks
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        }
      />

      {todayTasks.length === 0 ? (
        <EmptyState
          compact
          icon={CalendarPlus}
          title="No tasks scheduled for today"
          description="Add a study session to organize what you want to accomplish today."
          action={
            <Button
              size="sm"
              onClick={() => openTaskModal({ defaultDate: todayKey })}
            >
              <Plus className="h-3.5 w-3.5" />
              Schedule Today&apos;s First Task
            </Button>
          }
        />
      ) : (
        <div className="divide-y divide-[var(--border-divider)]">
          {todayTasks.map((task) => {
            const isCompleted = task.status === TASK_STATUS.COMPLETED;
            const subject = subjectMap.get(task.subjectId);
            const priorityMeta =
              PRIORITY_META[task.priority] || PRIORITY_META.MEDIUM;

            return (
              <div
                key={task.id}
                className="py-3 first:pt-1 last:pb-1 flex items-start gap-3"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isCompleted}
                  aria-label={
                    isCompleted
                      ? `Mark "${task.title}" as pending`
                      : `Mark "${task.title}" as completed`
                  }
                  onClick={() => toggleTaskStatus(task.id)}
                  className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]/50 ${
                    isCompleted
                      ? "bg-[var(--accent-green)] border-[var(--accent-green)] text-white"
                      : "bg-[var(--surface)] border-[var(--border-checkbox)] hover:border-[var(--accent-blue)]"
                  }`}
                >
                  {isCompleted && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p
                      className={`text-sm font-medium break-words ${
                        isCompleted
                          ? "line-through text-[var(--text-muted)]"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {task.title}
                    </p>

                    <div className="flex items-center gap-1 shrink-0">
                      <Badge
                        className={
                          isCompleted
                            ? "bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25"
                            : "bg-[var(--accent-indigo)]/12 text-[var(--accent-indigo)] border-[var(--accent-indigo)]/25"
                        }
                      >
                        {isCompleted ? "Completed" : "Pending"}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => openTaskModal({ task })}
                        aria-label={`Edit "${task.title}"`}
                        className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingTask(task)}
                        aria-label={`Delete "${task.title}"`}
                        className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-pink-text)] hover:bg-[var(--accent-pink)]/12 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {subject && (
                      <Badge
                        dotColor={subject.color}
                        className="bg-[var(--surface-secondary)] text-[var(--text-primary)] border-[var(--border-subtle)]"
                      >
                        {subject.name}
                      </Badge>
                    )}

                    <Badge className={priorityMeta.badgeClass}>
                      {priorityMeta.label}
                    </Badge>

                    <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                      <Clock className="h-3 w-3 text-[var(--text-muted)]" />
                      {formatDuration(task.estimatedMinutes)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <DeleteTaskDialog
        task={deletingTask}
        isOpen={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={async () => {
          if (deletingTask) {
            await deleteTask(deletingTask.id);
            setDeletingTask(null);
          }
        }}
      />
    </Card>
  );
}
