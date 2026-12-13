"use client";

import { RotateCcw } from "lucide-react";
import { PRIORITIES, TASK_STATUS } from "@/lib/constants";

export function TaskFilters({ filters, subjects, onChange, onReset }) {
  const statusTabs = [
    { value: "ALL", label: "All Tasks" },
    { value: TASK_STATUS.PENDING, label: "Pending" },
    { value: TASK_STATUS.COMPLETED, label: "Completed" },
  ];

  const hasActiveFilter =
    filters.status !== "ALL" ||
    filters.subjectId !== "ALL" ||
    filters.priority !== "ALL";

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white border border-[#E9ECF3] rounded-2xl p-3.5 shadow-[0_1px_2px_rgba(32,37,56,0.03)]">
      {/* Status segmented tabs */}
      <div
        className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F7F8FC] border border-[#E9ECF3]"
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
                  ? "bg-white text-[#202538] shadow-2xs border border-[#E9ECF3]"
                  : "text-[#788197] hover:text-[#202538]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Subject & Priority filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filter by subject"
          value={filters.subjectId}
          onChange={(e) => onChange({ ...filters, subjectId: e.target.value })}
          className="h-9 rounded-xl border border-[#E9ECF3] bg-white px-3 text-xs font-medium text-[#202538] focus:outline-none focus:ring-2 focus:ring-[#4F7DF3]/30"
        >
          <option value="ALL">All Subjects</option>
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
          className="h-9 rounded-xl border border-[#E9ECF3] bg-white px-3 text-xs font-medium text-[#202538] focus:outline-none focus:ring-2 focus:ring-[#4F7DF3]/30"
        >
          <option value="ALL">All Priorities</option>
          <option value={PRIORITIES.HIGH}>High Priority</option>
          <option value={PRIORITIES.MEDIUM}>Medium Priority</option>
          <option value={PRIORITIES.LOW}>Low Priority</option>
        </select>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium text-[#788197] hover:text-[#202538] hover:bg-[#F7F8FC] border border-[#E9ECF3] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
