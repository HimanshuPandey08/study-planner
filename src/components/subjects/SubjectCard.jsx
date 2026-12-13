"use client";

import { CheckCircle2, ListTodo, Pencil, Trash2 } from "lucide-react";
import { ProgressBar } from "@/components/common/ProgressBar";

export function SubjectCard({
  subject,
  stats,
  isSelected,
  onSelect,
  onEdit,
  onDelete,
}) {
  const { totalCount, completedCount, pendingCount, completionPercent } = stats;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(subject.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(subject.id);
        }
      }}
      aria-pressed={isSelected}
      className={`rounded-2xl border bg-white p-4 sm:p-5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F7DF3] ${
        isSelected
          ? "border-[#4F7DF3] ring-1 ring-[#4F7DF3]/25 shadow-sm"
          : "border-[#E9ECF3] hover:border-[#D3DAF0] shadow-[0_1px_3px_rgba(32,37,56,0.04)]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className="mt-1 h-4 w-4 rounded-md shrink-0 shadow-2xs"
            style={{ backgroundColor: subject.color }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-semibold text-[#202538] truncate">
              {subject.name}
            </h3>
            {subject.description ? (
              <p className="mt-1 text-xs text-[#788197] line-clamp-2 leading-relaxed">
                {subject.description}
              </p>
            ) : (
              <p className="mt-1 text-xs text-[#A0A7B5] italic">
                No description
              </p>
            )}
          </div>
        </div>

        <div
          className="flex items-center gap-1 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onEdit(subject)}
            aria-label={`Edit ${subject.name}`}
            className="p-1.5 rounded-lg text-[#788197] hover:text-[#202538] hover:bg-[#F7F8FC] transition-colors cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(subject)}
            aria-label={`Delete ${subject.name}`}
            className="p-1.5 rounded-lg text-[#788197] hover:text-[#C84B7F] hover:bg-[#EC78A8]/12 transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-3 text-[#788197]">
            <span className="inline-flex items-center gap-1">
              <ListTodo className="h-3.5 w-3.5 text-[#A0A7B5]" />
              {totalCount} task{totalCount === 1 ? "" : "s"}
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#34B67A]" />
              {completedCount} completed
            </span>
          </div>
          <span className="font-semibold text-[#202538]">
            {completionPercent}%
          </span>
        </div>

        <ProgressBar
          value={completionPercent}
          color={subject.color}
          height="h-2"
          label={`${subject.name} completion`}
        />

        <p className="text-[11px] text-[#788197]">
          {pendingCount > 0
            ? `${pendingCount} pending task${pendingCount === 1 ? "" : "s"}`
            : totalCount > 0
            ? "All associated tasks completed"
            : "No tasks linked yet"}
        </p>
      </div>
    </div>
  );
}
