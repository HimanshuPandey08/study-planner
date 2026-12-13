"use client";

import { Check, Clock, Plus } from "lucide-react";
import { TASK_STATUS } from "@/lib/constants";
import {
  formatDuration,
  formatShortDate,
  formatShortWeekday,
  getWeekDates,
} from "@/lib/date-utils";

export function WeekView({
  selectedDate,
  todayKey,
  startOfWeek,
  tasksByDate,
  subjectMap,
  onSelectDate,
  onToggleTask,
  onAddTaskForDate,
}) {
  const weekDates = getWeekDates(selectedDate, startOfWeek);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
      {weekDates.map((dateKey) => {
        const dayTasks = tasksByDate.get(dateKey) || [];
        const isToday = dateKey === todayKey;
        const isSelected = dateKey === selectedDate;

        return (
          <div
            key={dateKey}
            className={`rounded-2xl border p-3 flex flex-col justify-between min-h-[200px] transition-colors ${
              isSelected
                ? "bg-white border-[#4F7DF3] ring-1 ring-[#4F7DF3]/25 shadow-xs"
                : "bg-white border-[#E9ECF3] shadow-[0_1px_2px_rgba(32,37,56,0.03)]"
            }`}
          >
            <div>
              {/* Day Column Header */}
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#F1F4FA]">
                <button
                  type="button"
                  onClick={() => onSelectDate(dateKey)}
                  className="text-left cursor-pointer group"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#788197]">
                    {formatShortWeekday(dateKey)}
                  </p>
                  <p
                    className={`text-sm font-bold mt-0.5 ${
                      isToday
                        ? "text-[#4F7DF3]"
                        : isSelected
                        ? "text-[#202538]"
                        : "text-[#202538] group-hover:text-[#4F7DF3]"
                    }`}
                  >
                    {formatShortDate(dateKey)}
                    {isToday && (
                      <span className="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[#4F7DF3]/10 text-[#4F7DF3]">
                        Today
                      </span>
                    )}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onAddTaskForDate(dateKey)}
                  aria-label={`Add task on ${dateKey}`}
                  className="p-1 rounded-lg text-[#788197] hover:text-[#4F7DF3] hover:bg-[#4F7DF3]/10 transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {/* Tasks inside day column */}
              {dayTasks.length === 0 ? (
                <p className="text-xs text-[#A0A7B5] py-4 text-center">
                  No tasks
                </p>
              ) : (
                <div className="space-y-2">
                  {dayTasks.map((task) => {
                    const subj = subjectMap.get(task.subjectId);
                    const done = task.status === TASK_STATUS.COMPLETED;

                    return (
                      <div
                        key={task.id}
                        onClick={() => onSelectDate(dateKey)}
                        className={`rounded-xl border p-2 transition-colors cursor-pointer ${
                          done
                            ? "bg-[#F7F8FC] border-[#E9ECF3]"
                            : "bg-white border-[#E9ECF3] hover:border-[#4F7DF3]/40"
                        }`}
                      >
                        <div className="flex items-start gap-2">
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
                                ? "bg-[#34B67A] border-[#34B67A] text-white"
                                : "bg-white border-[#CFD6E6] hover:border-[#4F7DF3]"
                            }`}
                          >
                            {done && <Check className="h-3 w-3 stroke-[2.5]" />}
                          </button>
                          <p
                            className={`text-xs font-medium leading-snug break-words ${
                              done
                                ? "line-through text-[#A0A7B5]"
                                : "text-[#202538]"
                            }`}
                          >
                            {task.title}
                          </p>
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px] text-[#788197]">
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

            {dayTasks.length > 0 && (
              <div className="pt-2 mt-2 border-t border-[#F1F4FA] text-[10px] text-[#788197] flex justify-between">
                <span>{dayTasks.length} total</span>
                <span>
                  {
                    dayTasks.filter((t) => t.status === TASK_STATUS.COMPLETED)
                      .length
                  }{" "}
                  done
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
