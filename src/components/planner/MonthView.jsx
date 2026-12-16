"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarPlus, Coffee, ListChecks, ListPlus } from "lucide-react";
import { PRIORITIES, QUICK_TASK_STATUS, TASK_STATUS } from "@/lib/constants";
import {
  getMonthGridDates,
  getWeekdayHeaders,
  parseDateKey,
} from "@/lib/date-utils";
import {
  getEventCategoryMeta,
  getEventDisplayState,
} from "@/lib/event-utils";
import { getQuickTaskPriorityMeta } from "@/lib/quick-task-utils";

const MAX_MONTH_CELL_PREVIEW_ITEMS = 4;

/**
 * Allocates up to `limit` preview slots across Events, Study Tasks, and Quick Tasks
 * round-robin so every active item type remains visible on crowded dates.
 */
function pickMonthCellItems(dayEvents, dayTasks, dayQuickTasks, limit = MAX_MONTH_CELL_PREVIEW_ITEMS) {
  const queues = [
    dayEvents.map((item) => ({ type: "EVENT", item })),
    dayTasks.map((item) => ({ type: "TASK", item })),
    dayQuickTasks.map((item) => ({ type: "QUICK_TASK", item })),
  ];
  const indices = [0, 0, 0];
  const chosen = [];

  let progressed = true;
  while (chosen.length < limit && progressed) {
    progressed = false;
    for (let q = 0; q < queues.length; q += 1) {
      if (chosen.length >= limit) break;
      if (indices[q] < queues[q].length) {
        chosen.push(queues[q][indices[q]]);
        indices[q] += 1;
        progressed = true;
      }
    }
  }

  const totalCount = dayEvents.length + dayTasks.length + dayQuickTasks.length;
  return {
    visibleItems: chosen,
    hiddenCount: Math.max(0, totalCount - chosen.length),
  };
}

export function MonthView({
  selectedDate,
  todayKey,
  startOfWeek,
  tasksByDate,
  quickTasksByDate,
  eventsByDate,
  subjectMap,
  restInfoByDate,
  showTasks = true,
  showQuickTasks = true,
  showEvents = true,
  onSelectDate,
  onOpenEventDetails,
  onOpenQuickTaskDetails,
  onAddTaskForDate,
  onAddQuickTaskForDate,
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
          const dayQuickTasks = showQuickTasks
            ? quickTasksByDate?.get(cell.dateKey) || []
            : [];
          const dayEvents = showEvents
            ? eventsByDate?.get(cell.dateKey) || []
            : [];
          const restInfo = restInfoByDate?.get(cell.dateKey) || null;
          const isToday = cell.dateKey === todayKey;
          const isSelected = cell.dateKey === selectedDate;
          const menuOpen = menuDateKey === cell.dateKey;
          const pendingTaskCount = dayTasks.filter(
            (t) => t.status === TASK_STATUS.PENDING
          ).length;

          const { visibleItems, hiddenCount } = pickMonthCellItems(
            dayEvents,
            dayTasks,
            dayQuickTasks
          );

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
              aria-label={`Select ${cell.dateKey}, ${dayTasks.length} study tasks, ${dayQuickTasks.length} quick tasks, ${dayEvents.length} events${
                restInfo ? ", scheduled rest day" : ""
              }`}
              aria-pressed={isSelected}
              className={`relative min-h-[82px] sm:min-h-[118px] p-1.5 sm:p-2 text-left flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-blue)] ${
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
                      {pendingTaskCount > 0 ? `${pendingTaskCount} left` : "Done"}
                    </span>
                  )
                )}
              </div>

              {/* Mobile compact indicators (squares=events, circles=study tasks, rings=quick tasks) */}
              {(dayEvents.length > 0 ||
                dayTasks.length > 0 ||
                dayQuickTasks.length > 0) && (
                <div className="flex sm:hidden flex-wrap items-center gap-1 mt-1">
                  {dayEvents.slice(0, 2).map((ev) => {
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
                  {dayTasks.slice(0, 2).map((task) => {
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
                  {dayQuickTasks.slice(0, 2).map((qt) => {
                    const prioMeta = getQuickTaskPriorityMeta(qt.priority);
                    return (
                      <span
                        key={qt.id}
                        className="h-2 w-2 rounded-full border-[1.5px]"
                        style={{
                          borderColor: prioMeta.dotColor,
                          opacity:
                            qt.status === QUICK_TASK_STATUS.COMPLETED ? 0.45 : 1,
                        }}
                      />
                    );
                  })}
                </div>
              )}

              {/* Desktop/Tablet preview items across all 3 independent layers */}
              {visibleItems.length > 0 && (
                <div className="hidden sm:flex flex-col gap-1 mt-1.5 w-full">
                  {visibleItems.map(({ type, item }) => {
                    if (type === "EVENT") {
                      const meta = getEventCategoryMeta(item.category);
                      const state = getEventDisplayState(item, todayKey);
                      const done = state === "COMPLETED";
                      return (
                        <button
                          key={`ev-${item.id}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuDateKey(null);
                            onSelectDate(cell.dateKey);
                            onOpenEventDetails?.(item);
                          }}
                          title={`Event (${meta.label}): ${item.title}`}
                          className={`w-full text-left flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold truncate border-l-2 transition-opacity cursor-pointer ${
                            meta.pillClass
                          } ${done ? "opacity-55 line-through" : ""}`}
                          style={{ borderLeftColor: meta.dotColor }}
                        >
                          <span className="truncate">{item.title}</span>
                        </button>
                      );
                    }

                    if (type === "QUICK_TASK") {
                      const done =
                        item.status === QUICK_TASK_STATUS.COMPLETED;
                      const isHigh = !done && item.priority === PRIORITIES.HIGH;
                      const prioMeta = getQuickTaskPriorityMeta(item.priority);
                      return (
                        <button
                          key={`qt-${item.id}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuDateKey(null);
                            onSelectDate(cell.dateKey);
                            onOpenQuickTaskDetails?.(item);
                          }}
                          title={`Quick Task (${prioMeta.label}): ${item.title}`}
                          className={`w-full text-left flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium truncate border border-dashed transition-colors cursor-pointer ${
                            done
                              ? "bg-[var(--surface-secondary)] text-[var(--text-muted)] border-[var(--border-subtle)] line-through opacity-65"
                              : isHigh
                              ? "bg-[#E5486D]/10 text-[#C92A4E] dark:text-[#FF8FA3] border-[#E5486D]/40"
                              : "bg-[var(--accent-orange)]/10 text-[var(--text-primary)] border-[var(--accent-orange)]/35 hover:border-[var(--accent-orange)]/60"
                          }`}
                        >
                          <ListChecks
                            className="h-2.5 w-2.5 shrink-0"
                            style={{ color: prioMeta.dotColor }}
                          />
                          <span className="truncate">{item.title}</span>
                        </button>
                      );
                    }

                    const subj = subjectMap.get(item.subjectId);
                    const done = item.status === TASK_STATUS.COMPLETED;
                    return (
                      <div
                        key={`task-${item.id}`}
                        title={`Study Task: ${item.title}`}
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
                        <span className="truncate">{item.title}</span>
                      </div>
                    );
                  })}

                  {hiddenCount > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuDateKey(null);
                        onSelectDate(cell.dateKey);
                        onViewMoreForDate?.(cell.dateKey);
                      }}
                      className="text-left text-[10px] font-semibold text-[var(--accent-blue)] hover:underline px-1 cursor-pointer"
                    >
                      +{hiddenCount} more
                    </button>
                  )}
                </div>
              )}

              {/* Date click action popover: Study Task / Quick Task / Important Event */}
              {menuOpen && (
                <div
                  role="menu"
                  aria-label={`Actions for ${cell.dateKey}`}
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute ${alignRight ? "right-1" : "left-1"} ${
                    openUpward ? "bottom-full mb-1" : "top-8"
                  } w-48 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-xl p-1.5 z-30 animate-[fadeIn_120ms_ease-out]`}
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
                      onAddQuickTaskForDate?.(cell.dateKey);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
                  >
                    <ListChecks className="h-3.5 w-3.5 text-[var(--accent-orange)] shrink-0" />
                    <span>Add Quick Task</span>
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
