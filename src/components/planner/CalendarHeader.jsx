"use client";

import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Plus,
} from "lucide-react";
import {
  formatDisplayDate,
  formatMonthYear,
  formatShortDate,
  getWeekDates,
  parseDateKey,
} from "@/lib/date-utils";
import { Button } from "@/components/common/Button";

export function CalendarHeader({
  view,
  onViewChange,
  selectedDate,
  todayKey,
  startOfWeek,
  dateFormat,
  onPrev,
  onNext,
  onToday,
  onAddTask,
  onAddQuickTask,
  onAddEvent,
}) {
  const { year, monthIndex } = parseDateKey(selectedDate);

  let periodLabel = "";
  if (view === "month") {
    periodLabel = formatMonthYear(year, monthIndex);
  } else if (view === "week") {
    const week = getWeekDates(selectedDate, startOfWeek);
    periodLabel = `${formatShortDate(week[0])} – ${formatShortDate(week[6])}`;
  } else {
    periodLabel = formatDisplayDate(selectedDate, dateFormat, {
      includeWeekday: true,
    });
  }

  const views = [
    { id: "day", label: "Day" },
    { id: "week", label: "Week" },
    { id: "month", label: "Month" },
  ];

  return (
    <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-[var(--card-shadow)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      {/* Left: Navigation & Period Label */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={onPrev}
            aria-label={`Previous ${view}`}
            className="h-9 w-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] hover:bg-[var(--surface-secondary)] dark:hover:bg-[var(--surface-track)] text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToday}
            disabled={selectedDate === todayKey}
            className="h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] hover:bg-[var(--surface-secondary)] dark:hover:bg-[var(--surface-track)] text-xs font-semibold text-[var(--text-primary)] disabled:opacity-50 transition-colors cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label={`Next ${view}`}
            className="h-9 w-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] hover:bg-[var(--surface-secondary)] dark:hover:bg-[var(--surface-track)] text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight ml-1">
          {periodLabel}
        </h2>
      </div>

      {/* Right: View Switcher + Add Actions */}
      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2">
        <div
          className="inline-flex items-center p-1 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)]"
          role="tablist"
          aria-label="Calendar view mode"
        >
          {views.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onViewChange(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--surface)] text-[var(--accent-blue)] shadow-2xs border border-[var(--border-subtle)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Button size="sm" variant="secondary" onClick={onAddEvent}>
            <CalendarPlus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Add Event</span>
            <span className="sm:hidden">Event</span>
          </Button>
          {onAddQuickTask && (
            <Button size="sm" variant="secondary" onClick={onAddQuickTask}>
              <ListChecks className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Add Quick Task</span>
              <span className="sm:hidden">Quick</span>
            </Button>
          )}
          <Button size="sm" onClick={onAddTask}>
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Add Task</span>
            <span className="sm:hidden">Task</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
