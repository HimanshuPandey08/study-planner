"use client";

import { TASK_STATUS } from "@/lib/constants";
import {
  getMonthGridDates,
  getWeekdayHeaders,
  parseDateKey,
} from "@/lib/date-utils";

export function MonthView({
  selectedDate,
  todayKey,
  startOfWeek,
  tasksByDate,
  subjectMap,
  onSelectDate,
}) {
  const { year, monthIndex } = parseDateKey(selectedDate);
  const weekdayHeaders = getWeekdayHeaders(startOfWeek);
  const cells = getMonthGridDates(year, monthIndex, startOfWeek);

  return (
    <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl shadow-[var(--card-shadow)] overflow-hidden">
      {/* Weekday Header Row */}
      <div className="grid grid-cols-7 border-b border-[var(--border-subtle)] bg-[var(--surface-secondary)]/85">
        {weekdayHeaders.map((dayName) => (
          <div
            key={dayName}
            className="py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
          >
            {dayName}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 divide-x divide-y divide-[var(--border-divider)]">
        {cells.map((cell) => {
          const dayTasks = tasksByDate.get(cell.dateKey) || [];
          const isToday = cell.dateKey === todayKey;
          const isSelected = cell.dateKey === selectedDate;
          const pendingCount = dayTasks.filter(
            (t) => t.status === TASK_STATUS.PENDING
          ).length;

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => onSelectDate(cell.dateKey)}
              aria-label={`Select ${cell.dateKey}, ${dayTasks.length} tasks`}
              aria-pressed={isSelected}
              className={`min-h-[74px] sm:min-h-[98px] p-1.5 sm:p-2 text-left flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-blue)] ${
                isSelected
                  ? "bg-[var(--accent-blue)]/10"
                  : cell.inCurrentMonth
                  ? "bg-[var(--surface)] hover:bg-[var(--surface-secondary)]/70"
                  : "bg-[var(--surface-secondary)]/45 hover:bg-[var(--surface-secondary)]/75"
              }`}
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <span
                  className={`inline-flex items-center justify-center h-6 w-6 rounded-full text-xs font-semibold ${
                    isToday
                      ? "bg-[var(--accent-blue)] text-white"
                      : isSelected
                      ? "bg-[var(--text-primary)] text-[var(--surface)]"
                      : cell.inCurrentMonth
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  {cell.dayNumber}
                </span>

                {dayTasks.length > 0 && (
                  <span className="hidden sm:inline-block text-[10px] font-medium text-[var(--text-secondary)]">
                    {pendingCount > 0 ? `${pendingCount} left` : "Done"}
                  </span>
                )}
              </div>

              {/* Mobile: compact colored dots */}
              {dayTasks.length > 0 && (
                <div className="flex sm:hidden flex-wrap gap-1 mt-1">
                  {dayTasks.slice(0, 4).map((task) => {
                    const subj = subjectMap.get(task.subjectId);
                    return (
                      <span
                        key={task.id}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: subj?.color || "var(--accent-blue)",
                          opacity:
                            task.status === TASK_STATUS.COMPLETED ? 0.45 : 1,
                        }}
                      />
                    );
                  })}
                </div>
              )}

              {/* Desktop/Tablet: limited task labels */}
              {dayTasks.length > 0 && (
                <div className="hidden sm:flex flex-col gap-1 mt-1.5 w-full">
                  {dayTasks.slice(0, 2).map((task) => {
                    const subj = subjectMap.get(task.subjectId);
                    const done = task.status === TASK_STATUS.COMPLETED;
                    return (
                      <div
                        key={task.id}
                        className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium truncate border ${
                          done
                            ? "bg-[var(--surface-secondary)] text-[var(--text-muted)] border-[var(--border-subtle)] line-through"
                            : "bg-[var(--surface)] dark:bg-[var(--surface-secondary)] text-[var(--text-primary)] border-[var(--border-subtle)]"
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full shrink-0"
                          style={{
                            backgroundColor:
                              subj?.color || "var(--accent-blue)",
                          }}
                        />
                        <span className="truncate">{task.title}</span>
                      </div>
                    );
                  })}
                  {dayTasks.length > 2 && (
                    <span className="text-[10px] font-semibold text-[var(--accent-blue)] px-1">
                      +{dayTasks.length - 2} more
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
