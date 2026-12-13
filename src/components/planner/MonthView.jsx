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
    <div className="bg-white border border-[#E9ECF3] rounded-2xl shadow-[0_1px_3px_rgba(32,37,56,0.04)] overflow-hidden">
      {/* Weekday Header Row */}
      <div className="grid grid-cols-7 border-b border-[#E9ECF3] bg-[#F7F8FC]/80">
        {weekdayHeaders.map((dayName) => (
          <div
            key={dayName}
            className="py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[#788197]"
          >
            {dayName}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 divide-x divide-y divide-[#F1F4FA]">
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
              className={`min-h-[74px] sm:min-h-[98px] p-1.5 sm:p-2 text-left flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4F7DF3] ${
                isSelected
                  ? "bg-[#4F7DF3]/[0.07]"
                  : cell.inCurrentMonth
                  ? "bg-white hover:bg-[#F7F8FC]"
                  : "bg-[#F7F8FC]/45 hover:bg-[#F7F8FC]"
              }`}
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <span
                  className={`inline-flex items-center justify-center h-6 w-6 rounded-full text-xs font-semibold ${
                    isToday
                      ? "bg-[#4F7DF3] text-white"
                      : isSelected
                      ? "bg-[#202538] text-white"
                      : cell.inCurrentMonth
                      ? "text-[#202538]"
                      : "text-[#A0A7B5]"
                  }`}
                >
                  {cell.dayNumber}
                </span>

                {dayTasks.length > 0 && (
                  <span className="hidden sm:inline-block text-[10px] font-medium text-[#788197]">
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
                          backgroundColor: subj?.color || "#4F7DF3",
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
                            ? "bg-[#F7F8FC] text-[#A0A7B5] border-[#E9ECF3] line-through"
                            : "bg-white text-[#202538] border-[#E9ECF3]"
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: subj?.color || "#4F7DF3",
                          }}
                        />
                        <span className="truncate">{task.title}</span>
                      </div>
                    );
                  })}
                  {dayTasks.length > 2 && (
                    <span className="text-[10px] font-semibold text-[#4F7DF3] px-1">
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
