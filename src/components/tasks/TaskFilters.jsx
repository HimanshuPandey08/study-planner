"use client";

import { RotateCcw, Search } from "lucide-react";
import { PRIORITIES, TASK_STATUS } from "@/lib/constants";
import { TASK_SORT_OPTIONS } from "@/lib/task-utils";

export function TaskFilters({
  filters,
  sortBy = "default",
  subjects,
  onChange,
  onSortChange,
  onReset,
}) {
  const statusTabs = [
    { value: "ALL", label: "All Tasks" },
    { value: TASK_STATUS.PENDING, label: "Pending" },
    { value: "OVERDUE", label: "Overdue" },
    { value: TASK_STATUS.COMPLETED, label: "Completed" },
  ];

  const hasActiveFilter =
    filters.status !== "ALL" ||
    filters.subjectId !== "ALL" ||
    filters.priority !== "ALL" ||
    Boolean(filters.search?.trim()) ||
    sortBy !== "default";

  return (
    <div className="flex flex-col gap-3 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-3.5 shadow-[var(--card-shadow)]">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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

        {/* Search input */}
        <div className="relative w-full lg:w-64">
          <Search className="h-3.5 w-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Search tasks"
            value={filters.search || ""}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search tasks..."
            className="w-full h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
          />
        </div>
      </div>

      {/* Subject, Priority, Sort & Reset */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filter by subject"
          value={filters.subjectId}
          onChange={(e) => onChange({ ...filters, subjectId: e.target.value })}
          className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
        >
          <option value="ALL">All Subjects</option>
          <option value="UNASSIGNED">Unassigned</option>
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

        {onSortChange && (
          <select
            aria-label="Sort tasks"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
          >
            {TASK_SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sort: {opt.label}
              </option>
            ))}
          </select>
        )}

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
