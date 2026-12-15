"use client";

import { RotateCcw, Search } from "lucide-react";
import { EVENT_CATEGORY_OPTIONS, EVENT_STATUS } from "@/lib/constants";

export function EventFilters({
  filters,
  subjects,
  onChange,
  onReset,
}) {
  const statusTabs = [
    { value: "ALL", label: "All Events" },
    { value: EVENT_STATUS.PENDING, label: "Pending" },
    { value: "OVERDUE", label: "Overdue" },
    { value: EVENT_STATUS.COMPLETED, label: "Completed" },
  ];

  const hasActiveFilter =
    filters.category !== "ALL" ||
    filters.eventStatus !== "ALL" ||
    filters.subjectId !== "ALL" ||
    Boolean(filters.search?.trim());

  return (
    <div className="flex flex-col gap-3 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-3.5 shadow-[var(--card-shadow)]">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)]"
          role="tablist"
          aria-label="Filter events by status"
        >
          {statusTabs.map((tab) => {
            const active = filters.eventStatus === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChange({ ...filters, eventStatus: tab.value })}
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

        <div className="relative w-full lg:w-64">
          <Search className="h-3.5 w-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Search events"
            value={filters.search || ""}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search events by title, notes, category..."
            className="w-full h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filter events by category"
          value={filters.category}
          onChange={(e) => onChange({ ...filters, category: e.target.value })}
          className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
        >
          <option value="ALL">All Categories</option>
          {EVENT_CATEGORY_OPTIONS.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter events by subject"
          value={filters.subjectId}
          onChange={(e) => onChange({ ...filters, subjectId: e.target.value })}
          className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
        >
          <option value="ALL">All Subjects</option>
          <option value="UNASSIGNED">No Subject</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onReset}
            className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-secondary)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear Event Filters
          </button>
        )}
      </div>
    </div>
  );
}
