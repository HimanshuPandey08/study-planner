"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarPlus, Coffee, ListPlus } from "lucide-react";
import { TASK_STATUS } from "@/lib/constants";
import {
  getMonthGridDates,
  getWeekdayHeaders,
  parseDateKey,
} from "@/lib/date-utils";
import {
  getEventCategoryMeta,
  getEventDisplayState,
} from "@/lib/event-utils";

export function MonthView({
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
  onOpenEventDetails,
  onAddTaskForDate,
  onAddEventForDate,
  onViewMoreForDate,
}) {
  const { year, monthIndex } = parseDateKey(selectedDate);
  const weekdayHeaders = getWeekdayHeaders(startOfWeek);
  const cells = getMonthGridDates(year, monthIndex, startOfWeek);
  const [menuDateKey, setMenuDateKey] = useState(null);
  const gridRef = useRef(null);

  useEffect(() => {
    if (!menuDateKey) return undefined;
    const handleOutside = (e) => {
      if (gridRef.current && !gridRef.current.contains(e.target)) {
        setMenuDateKey(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setMenuDateKey(null);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [menuDateKey]);

  return (
    <div
      ref={gridRef}
      className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl shadow-[var(--card-shadow)] overflow-visible"
    >
      {/* Weekday Header Row */}
      <div className="grid grid-cols-7 border-b border-[var(--border-subtle)] bg-[var(--surface-secondary)]/85 rounded-t-2xl overflow-hidden">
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
        {cells.map((cell, index) => {
          const dayTasks = showTasks ? tasksByDate.get(cell.dateKey) || [] : [];
          const dayEvents = showEvents
            ? eventsByDate?.get(cell.dateKey) || []
            : [];
          const restInfo = restInfoByDate?.get(cell.dateKey) || null;
          const isToday = cell.dateKey === todayKey;
          const isSelected = cell.dateKey === selectedDate;
          const menuOpen = menuDateKey === cell.dateKey;
          const pendingCount = dayTasks.filter(
            (t) => t.status === TASK_STATUS.PENDING
          ).length;

          const colIndex = index % 7;
          const alignRight = colIndex >= 4;
          const openUpward = index >= 28;

          return (
            <div
              key={cell.dateKey}
              role="button"
              tabIndex={0}
              onClick={() => {
                onSelectDate(cell.dateKey);
                setMenuDateKey((prev) =>
                  prev === cell.dateKey ? null : cell.dateKey
                );
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectDate(cell.dateKey);
                  setMenuDateKey((prev) =>
                    prev === cell.dateKey ? null : cell.dateKey
                  );
                }
              }}
              aria-label={`Select ${cell.dateKey}, ${dayTasks.length} tasks, ${dayEvents.length} events${
                restInfo ? ", scheduled rest day" : ""
              }`}
              aria-pressed={isSelected}
              className={`relative min-h-[78px] sm:min-h-[110px] p-1.5 sm:p-2 text-left flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-blue)] ${
                isSelected
                  ? "bg-[var(--accent-blue)]/10"
                  : restInfo
                  ? "bg-[var(--accent-purple)]/8 hover:bg-[var(--accent-purple)]/14"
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

                {restInfo ? (
                  <span
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-[var(--accent-purple)]/18 text-[var(--accent-indigo)]"
                    title={restInfo.reason || "Scheduled rest day"}
                  >
                    <Coffee className="h-2.5 w-2.5" />
                    <span className="hidden sm:inline">Rest</span>
                  </span>
                ) : (
                  dayTasks.length > 0 && (
                    <span className="hidden sm:inline-block text-[10px] font-medium text-[var(--text-secondary)]">
                      {pendingCount > 0 ? `${pendingCount} left` : "Done"}
                    </span>
                  )
                )}
              </div>

              {/* Mobile: compact indicators (diamonds for events, dots for tasks) */}
              {(dayEvents.length > 0 || dayTasks.length > 0) && (
                <div className="flex sm:hidden flex-wrap items-center gap-1 mt-1">
                  {dayEvents.slice(0, 3).map((ev) => {
                    const meta = getEventCategoryMeta(ev.category);
                    return (
                      <span
                        key={ev.id}
                        className="h-2 w-2 rounded-[2px]"
                        style={{
                          backgroundColor: meta.dotColor,
                          opacity: ev.status === "COMPLETED" ? 0.45 : 1,
                        }}
                      />
                    );
                  })}
                  {dayTasks.slice(0, 3).map((task) => {
                    const subj = subjectMap.get(task.subjectId);
                    return (
                      <span
                        key={task.id}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor:
                            subj?.color || "var(--accent-blue)",
                          opacity:
                            task.status === TASK_STATUS.COMPLETED ? 0.45 : 1,
                        }}
                      />
                    );
                  })}
                </div>
              )}

              {/* Desktop/Tablet: distinct event badges + limited task labels */}
              {(dayEvents.length > 0 || dayTasks.length > 0) && (
                <div className="hidden sm:flex flex-col gap-1 mt-1.5 w-full">
                  {dayEvents.slice(0, 2).map((ev) => {
                    const meta = getEventCategoryMeta(ev.category);
                    const state = getEventDisplayState(ev, todayKey);
                    const done = state === "COMPLETED";
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuDateKey(null);
                          onSelectDate(cell.dateKey);
                          onOpenEventDetails?.(ev);
                        }}
                        title={`${meta.label}: ${ev.title}`}
                        className={`w-full text-left flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold truncate border-l-2 transition-opacity cursor-pointer ${
                          meta.pillClass
                        } ${done ? "opacity-55 line-through" : ""}`}
                        style={{ borderLeftColor: meta.dotColor }}
                      >
                        <span className="truncate">{ev.title}</span>
                      </button>
                    );
                  })}

                  {dayEvents.length > 2 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuDateKey(null);
                        onSelectDate(cell.dateKey);
                        onViewMoreForDate?.(cell.dateKey);
                      }}
                      className="text-left text-[10px] font-semibold text-[var(--accent-indigo)] hover:underline px-1 cursor-pointer"
                    >
                      +{dayEvents.length - 2} more events
                    </button>
                  )}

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
                      +{dayTasks.length - 2} more tasks
                    </span>
                  )}
                </div>
              )}

              {/* Date click action popover: Add Study Task / Add Important Event */}
              {menuOpen && (
                <div
                  role="menu"
                  aria-label={`Actions for ${cell.dateKey}`}
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute ${alignRight ? "right-1" : "left-1"} ${
                    openUpward ? "bottom-full mb-1" : "top-8"
                  } w-44 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-xl p-1.5 z-30 animate-[fadeIn_120ms_ease-out]`}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuDateKey(null);
                      onAddTaskForDate?.(cell.dateKey);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
                  >
                    <ListPlus className="h-3.5 w-3.5 text-[var(--accent-blue)] shrink-0" />
                    <span>Add Study Task</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuDateKey(null);
                      onAddEventForDate?.(cell.dateKey);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
                  >
                    <CalendarPlus className="h-3.5 w-3.5 text-[var(--accent-indigo)] shrink-0" />
                    <span>Add Important Event</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
