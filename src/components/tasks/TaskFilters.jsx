"use client";

import { RotateCcw } from "lucide-react";
import { PRIORITIES, TASK_STATUS } from "@/lib/constants";

export function TaskFilters({ filters, subjects, onChange, onReset }) {
  const statusTabs = [
    { value: "ALL", label: "All Tasks" },
    { value: TASK_STATUS.PENDING, label: "Pending" },
    { value: TASK_STATUS.COMPLETED, label: "Completed" },
  ];

  const hasActiveFilter =
    filters.status !== "ALL" ||
    filters.subjectId !== "ALL" ||
    filters.priority !== "ALL";

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-3.5 shadow-[var(--card-shadow)]">
      {/* Status segmented tabs */}
      <div
        className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)]"
        role="tablist"
        aria-label="Filter tasks by status"
      >
        {statusTabs.map((tab) => {
          const active = filters.status === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange({ ...filters, status: tab.value })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs border border-[var(--border-subtle)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Subject & Priority filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filter by subject"
          value={filters.subjectId}
          onChange={(e) => onChange({ ...filters, subjectId: e.target.value })}
          className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
        >
          <option value="ALL">All Subjects</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          value={filters.priority}
          onChange={(e) => onChange({ ...filters, priority: e.target.value })}
          className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
        >
          <option value="ALL">All Priorities</option>
          <option value={PRIORITIES.HIGH}>High Priority</option>
          <option value={PRIORITIES.MEDIUM}>Medium Priority</option>
          <option value={PRIORITIES.LOW}>Low Priority</option>
        </select>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
