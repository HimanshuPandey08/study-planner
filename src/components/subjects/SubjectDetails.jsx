"use client";

import { useState } from "react";
import { BookOpen, CheckCircle2, Clock, Pencil, Plus, Trash2 } from "lucide-react";
import { TASK_STATUS } from "@/lib/constants";
import { Card } from "@/components/common/Card";
import { Button } from "@/components/common/Button";
import { ProgressBar } from "@/components/common/ProgressBar";
import { EmptyState } from "@/components/common/EmptyState";
import { TaskCard } from "@/components/tasks/TaskCard";

export function SubjectDetails({
  subject,
  tasks,
  todayKey,
  dateFormat,
  onAddTask,
  onEditSubject,
  onDeleteSubject,
  onToggleTask,
  onEditTask,
  onDeleteTask,
}) {
  const [tab, setTab] = useState("ALL");

  if (!subject) {
    return (
      <Card>
        <EmptyState
          compact
          icon={BookOpen}
          title="Select a subject"
          description="Click any subject card to inspect its tasks, completion rate, and pending sessions."
        />
      </Card>
    );
  }

  const completedTasks = tasks.filter(
    (t) => t.status === TASK_STATUS.COMPLETED
  );
  const pendingTasks = tasks.filter((t) => t.status === TASK_STATUS.PENDING);
  const completionPercent =
    tasks.length > 0
      ? Math.round((completedTasks.length / tasks.length) * 100)
      : 0;

  const visibleTasks =
    tab === "PENDING"
      ? pendingTasks
      : tab === "COMPLETED"
      ? completedTasks
      : tasks;

  return (
    <Card className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className="mt-1 h-4 w-4 rounded-md shrink-0"
            style={{ backgroundColor: subject.color }}
          />
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[var(--text-primary)] break-words">
              {subject.name}
            </h2>
            {subject.description && (
              <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                {subject.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onEditSubject(subject)}
            aria-label={`Edit ${subject.name}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onDeleteSubject(subject)}
            aria-label={`Delete ${subject.name}`}
            className="hover:text-[var(--accent-pink-text)] hover:bg-[var(--accent-pink)]/12"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)] p-2.5 text-center">
          <p className="text-base font-bold text-[var(--text-primary)]">
            {tasks.length}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">Total</p>
        </div>
        <div className="rounded-xl bg-[var(--accent-green)]/12 border border-[var(--accent-green)]/25 p-2.5 text-center">
          <p className="text-base font-bold text-[var(--accent-green-text)]">
            {completedTasks.length}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] inline-flex items-center justify-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-[var(--accent-green)]" />
            Done
          </p>
        </div>
        <div className="rounded-xl bg-[var(--accent-orange)]/12 border border-[var(--accent-orange)]/25 p-2.5 text-center">
          <p className="text-base font-bold text-[var(--accent-orange-text)]">
            {pendingTasks.length}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] inline-flex items-center justify-center gap-1">
            <Clock className="h-3 w-3 text-[var(--accent-orange)]" />
            Pending
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[var(--text-secondary)]">
            Completion rate
          </span>
          <span className="font-semibold text-[var(--text-primary)]">
            {completionPercent}%
          </span>
        </div>
        <ProgressBar
          value={completionPercent}
          color={subject.color}
          height="h-2.5"
          label={`${subject.name} details completion`}
        />
      </div>

      {/* Filter tabs + Add Task */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)]">
          {[
            { id: "ALL", label: `All (${tasks.length})` },
            { id: "PENDING", label: `Pending (${pendingTasks.length})` },
            { id: "COMPLETED", label: `Done (${completedTasks.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                tab === item.id
                  ? "bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs border border-[var(--border-subtle)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <Button size="sm" onClick={() => onAddTask(subject.id)}>
          <Plus className="h-3.5 w-3.5" />
          Add Task
        </Button>
      </div>

      {/* Associated Tasks List */}
      {visibleTasks.length === 0 ? (
        <EmptyState
          compact
          icon={BookOpen}
          title="No tasks in this view"
          description="Add a new study task for this subject or switch tabs."
        />
      ) : (
        <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
          {visibleTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              subject={null}
              todayKey={todayKey}
              dateFormat={dateFormat}
              showDate
              onToggle={onToggleTask}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
