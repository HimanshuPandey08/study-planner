"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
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
    <div className="bg-white border border-[#E9ECF3] rounded-2xl p-4 shadow-[0_1px_2px_rgba(32,37,56,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-3">
      {/* Left: Navigation & Period Label */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={onPrev}
            aria-label={`Previous ${view}`}
            className="h-9 w-9 rounded-xl border border-[#E9ECF3] bg-white hover:bg-[#F7F8FC] text-[#202538] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToday}
            disabled={selectedDate === todayKey}
            className="h-9 px-3 rounded-xl border border-[#E9ECF3] bg-white hover:bg-[#F7F8FC] text-xs font-semibold text-[#202538] disabled:opacity-50 transition-colors cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label={`Next ${view}`}
            className="h-9 w-9 rounded-xl border border-[#E9ECF3] bg-white hover:bg-[#F7F8FC] text-[#202538] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <h2 className="text-base sm:text-lg font-bold text-[#202538] tracking-tight ml-1">
          {periodLabel}
        </h2>
      </div>

      {/* Right: View Switcher + Add Task */}
      <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5">
        <div
          className="inline-flex items-center p-1 rounded-xl bg-[#F7F8FC] border border-[#E9ECF3]"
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
                    ? "bg-white text-[#4F7DF3] shadow-2xs border border-[#E9ECF3]"
                    : "text-[#788197] hover:text-[#202538]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <Button size="md" onClick={onAddTask}>
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </div>
    </div>
  );
}
