"use client";

import { Check, Clock, Coffee, Lock } from "lucide-react";
import { TASK_STATUS } from "@/lib/constants";
import {
  formatDuration,
  formatShortDate,
  formatShortWeekday,
  getWeekDates,
} from "@/lib/date-utils";
import {
  formatEventTime,
  getEventCategoryMeta,
  getEventDisplayState,
} from "@/lib/event-utils";
import { DateActionMenu } from "@/components/events/DateActionMenu";
import { EventCategoryIcon } from "@/components/events/EventCategoryIcon";

export function WeekView({
  selectedDate,
  todayKey,
  startOfWeek,
  tasksByDate,
  eventsByDate,
  subjectMap,
  restInfoByDate,
  showTasks = true,
  showEvents = true,
  onSelectDate,
  onToggleTask,
  onOpenEventDetails,
  onAddTaskForDate,
  onAddEventForDate,
}) {
  const weekDates = getWeekDates(selectedDate, startOfWeek);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
      {weekDates.map((dateKey) => {
        const dayTasks = showTasks ? tasksByDate.get(dateKey) || [] : [];
        const dayEvents = showEvents ? eventsByDate?.get(dateKey) || [] : [];
        const restInfo = restInfoByDate?.get(dateKey) || null;
        const isToday = dateKey === todayKey;
        const isSelected = dateKey === selectedDate;
        const isPastDay = dateKey < todayKey;
        const isFutureDay = dateKey > todayKey;
        const canToggleDay = isToday;

        return (
          <div
            key={dateKey}
            className={`rounded-2xl border p-3 flex flex-col justify-between min-h-[215px] transition-colors ${
              isSelected
                ? "bg-[var(--surface)] border-[var(--accent-blue)] ring-1 ring-[var(--accent-blue)]/25 shadow-xs"
                : restInfo
                ? "bg-[var(--accent-purple)]/6 border-[var(--accent-purple)]/30 shadow-[var(--card-shadow)]"
                : "bg-[var(--surface)] border-[var(--border-subtle)] shadow-[var(--card-shadow)]"
            }`}
          >
            <div>
              {/* Day Column Header */}
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[var(--border-divider)]">
                <button
                  type="button"
                  onClick={() => onSelectDate(dateKey)}
                  className="text-left cursor-pointer group"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {formatShortWeekday(dateKey)}
                  </p>
                  <p
                    className={`text-sm font-bold mt-0.5 ${
                      isToday
                        ? "text-[var(--accent-blue)]"
                        : "text-[var(--text-primary)] group-hover:text-[var(--accent-blue)]"
                    }`}
                  >
                    {formatShortDate(dateKey)}
                    {isToday && (
                      <span className="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[var(--accent-blue)]/12 text-[var(--accent-blue)]">
                        Today
                      </span>
                    )}
                  </p>
                </button>

                <DateActionMenu
                  compact
                  dateKey={dateKey}
                  onAddTask={onAddTaskForDate}
                  onAddEvent={onAddEventForDate}
                />
              </div>

              {restInfo && (
                <div className="mb-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent-purple)]/15 text-[var(--accent-indigo)] text-[10px] font-semibold">
                  <Coffee className="h-3 w-3" />
                  <span>Rest Day</span>
                </div>
              )}

              {/* Events section kept cleanly separated from study tasks */}
              {dayEvents.length > 0 && (
                <div className="space-y-1.5 mb-2.5">
                  {dayEvents.map((ev) => {
                    const meta = getEventCategoryMeta(ev.category);
                    const state = getEventDisplayState(ev, todayKey);
                    const done = state === "COMPLETED";
                    const overdue = state === "OVERDUE";
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => {
                          onSelectDate(dateKey);
                          onOpenEventDetails?.(ev);
                        }}
                        className={`w-full text-left rounded-xl border border-l-2 px-2 py-1.5 transition-colors cursor-pointer ${
                          meta.pillClass
                        } ${done ? "opacity-60" : ""}`}
                        style={{ borderLeftColor: meta.dotColor }}
                      >
                        <div className="flex items-center gap-1.5">
                          <EventCategoryIcon
                            category={ev.category}
                            className="h-3 w-3 shrink-0"
                          />
                          <span
                            className={`text-[11px] font-semibold leading-tight truncate ${
                              done ? "line-through" : ""
                            }`}
                          >
                            {ev.title}
                          </span>
                        </div>
                        {(overdue || (!ev.isAllDay && ev.startTime) || ev.isMultiDay) && (
                          <p className="mt-0.5 text-[10px] opacity-85 truncate">
                            {overdue
                              ? "Overdue"
                              : !ev.isAllDay && ev.startTime
                              ? formatEventTime(ev.startTime)
                              : "Multi-day"}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Tasks inside day column */}
              {dayTasks.length === 0 ? (
                dayEvents.length === 0 && (
                  <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                    Nothing scheduled
                  </p>
                )
              ) : (
                <div className="space-y-2">
                  {dayTasks.map((task) => {
                    const subj = subjectMap.get(task.subjectId);
                    const done = task.status === TASK_STATUS.COMPLETED;
                    const lockReason = isPastDay
                      ? "Past tasks are locked"
                      : isFutureDay
                      ? "Complete on scheduled date"
                      : "";

                    return (
                      <div
                        key={task.id}
                        onClick={() => onSelectDate(dateKey)}
                        className={`rounded-xl border p-2 transition-colors cursor-pointer ${
                          done
                            ? "bg-[var(--surface-secondary)]/70 border-[var(--border-subtle)]"
                            : "bg-[var(--surface)] dark:bg-[var(--surface-secondary)] border-[var(--border-subtle)] hover:border-[var(--accent-blue)]/45"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {canToggleDay ? (
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={done}
                              aria-label={`Toggle "${task.title}"`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleTask(task.id);
                              }}
                              className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                                done
                                  ? "bg-[var(--accent-green)] border-[var(--accent-green)] text-white"
                                  : "bg-[var(--surface)] border-[var(--border-checkbox)] hover:border-[var(--accent-blue)]"
                              }`}
                            >
                              {done && <Check className="h-3 w-3 stroke-[2.5]" />}
                            </button>
                          ) : (
                            <span
                              title={lockReason}
                              aria-label={lockReason}
                              className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 opacity-70 ${
                                done
                                  ? "bg-[var(--accent-green)]/25 border-[var(--accent-green)]/40 text-[var(--accent-green-text)]"
                                  : "bg-[var(--surface-muted)] border-[var(--border-subtle)] text-[var(--text-muted)]"
                              }`}
                            >
                              {done ? (
                                <Check className="h-2.5 w-2.5 stroke-[2.5]" />
                              ) : (
                                <Lock className="h-2.5 w-2.5" />
                              )}
                            </span>
                          )}
                          <p
                            className={`text-xs font-medium leading-snug break-words ${
                              done
                                ? "line-through text-[var(--text-muted)]"
                                : "text-[var(--text-primary)]"
                            }`}
                          >
                            {task.title}
                          </p>
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px] text-[var(--text-secondary)]">
                          {subj && (
                            <span className="inline-flex items-center gap-1 truncate">
                              <span
                                className="h-1.5 w-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: subj.color }}
                              />
                              <span className="truncate">{subj.name}</span>
                            </span>
                          )}
                          <span className="inline-flex items-center gap-0.5 shrink-0">
                            <Clock className="h-2.5 w-2.5" />
                            {formatDuration(task.estimatedMinutes)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
