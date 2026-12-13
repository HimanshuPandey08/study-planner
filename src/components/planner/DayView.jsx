"use client";

import { CalendarPlus, Plus } from "lucide-react";
import { TASK_STATUS } from "@/lib/constants";
import { formatDisplayDate, formatDuration } from "@/lib/date-utils";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { TaskCard } from "@/components/tasks/TaskCard";

export function DayView({
  selectedDate,
  todayKey,
  dateFormat,
  tasks,
  subjectMap,
  onToggleTask,
  onEditTask,
  onDeleteTask,
  onRescheduleTask,
  onAddTask,
}) {
  const completedCount = tasks.filter(
    (t) => t.status === TASK_STATUS.COMPLETED
  ).length;
  const totalMinutes = tasks.reduce(
    (sum, t) => sum + (Number(t.estimatedMinutes) || 0),
    0
  );

  return (
    <div className="bg-white border border-[#E9ECF3] rounded-2xl p-5 shadow-[0_1px_3px_rgba(32,37,56,0.04)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E9ECF3]">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-[#202538]">
              {formatDisplayDate(selectedDate, dateFormat, {
                includeWeekday: true,
              })}
            </h3>
            {selectedDate === todayKey && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#4F7DF3]/10 text-[#4F7DF3]">
                Today
              </span>
            )}
          </div>
          <p className="text-xs text-[#788197] mt-0.5">
            {tasks.length} task{tasks.length === 1 ? "" : "s"} • {completedCount}{" "}
            completed • {formatDuration(totalMinutes)} planned
          </p>
        </div>

        <Button size="sm" onClick={onAddTask}>
          <Plus className="h-3.5 w-3.5" />
          Schedule Task
        </Button>
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          icon={CalendarPlus}
          title="No tasks match this day"
          description="Add a study task for this date or adjust your active filters."
          action={
            <Button size="sm" onClick={onAddTask}>
              <Plus className="h-3.5 w-3.5" />
              Add Task for This Day
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              subject={subjectMap.get(task.subjectId)}
              dateFormat={dateFormat}
              onToggle={onToggleTask}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
              onReschedule={onRescheduleTask}
            />
          ))}
        </div>
      )}
    </div>
  );
}
