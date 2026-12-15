"use client";

import { CalendarDays, CalendarPlus, Coffee, Plus } from "lucide-react";
import { TASK_STATUS } from "@/lib/constants";
import { formatDisplayDate, formatDuration } from "@/lib/date-utils";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { TaskCard } from "@/components/tasks/TaskCard";
import { EventCard } from "@/components/events/EventCard";
import { DateActionMenu } from "@/components/events/DateActionMenu";

export function DayView({
  selectedDate,
  todayKey,
  dateFormat,
  timezone,
  tasks,
  events = [],
  subjectMap,
  restInfo = null,
  showTasks = true,
  showEvents = true,
  onToggleTask,
  onEditTask,
  onDeleteTask,
  onRescheduleTask,
  onOpenEventDetails,
  onToggleEventStatus,
  onEditEvent,
  onDeleteEvent,
  onAddTask,
  onAddEvent,
  onScheduleRestDay,
}) {
  const completedCount = tasks.filter(
    (t) => t.status === TASK_STATUS.COMPLETED
  ).length;
  const totalMinutes = tasks.reduce(
    (sum, t) => sum + (Number(t.estimatedMinutes) || 0),
    0
  );

  return (
    <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-[var(--card-shadow)] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              {formatDisplayDate(selectedDate, dateFormat, {
                includeWeekday: true,
              })}
            </h3>
            {selectedDate === todayKey && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent-blue)]/12 text-[var(--accent-blue)]">
                Today
              </span>
            )}
            {restInfo && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent-purple)]/15 text-[var(--accent-indigo)]">
                <Coffee className="h-3 w-3" />
                Rest Day{restInfo.reason ? `: ${restInfo.reason}` : ""}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {events.length} event{events.length === 1 ? "" : "s"} •{" "}
            {tasks.length} study task{tasks.length === 1 ? "" : "s"} (
            {completedCount} completed, {formatDuration(totalMinutes)} planned)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedDate >= todayKey && !restInfo && onScheduleRestDay && (
            <Button size="sm" variant="secondary" onClick={onScheduleRestDay}>
              <Coffee className="h-3.5 w-3.5" />
              Schedule Rest
            </Button>
          )}
          <DateActionMenu
            label="Add to Day"
            dateKey={selectedDate}
            onAddTask={onAddTask}
            onAddEvent={onAddEvent}
          />
        </div>
      </div>

      {/* Important Events for this day */}
      {showEvents && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-[var(--accent-indigo)]" />
              Calendar Events ({events.length})
            </h4>
            <button
              type="button"
              onClick={onAddEvent}
              className="text-xs font-medium text-[var(--accent-indigo)] hover:underline cursor-pointer"
            >
              + Add Important Event
            </button>
          </div>

          {events.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface-secondary)]/55 px-4 py-3 text-xs text-[var(--text-muted)]">
              No calendar events on this date.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {events.map((ev) => (
                <EventCard
                  key={ev.id}
                  event={ev}
                  subject={subjectMap.get(ev.subjectId)}
                  todayKey={todayKey}
                  dateFormat={dateFormat}
                  timezone={timezone}
                  onOpenDetails={onOpenEventDetails}
                  onToggleStatus={onToggleEventStatus}
                  onEdit={onEditEvent}
                  onDelete={onDeleteEvent}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Study Tasks for this day */}
      {showTasks && (
        <div className="space-y-3 pt-2 border-t border-[var(--border-divider)]">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Study Tasks ({tasks.length})
            </h4>
            <button
              type="button"
              onClick={onAddTask}
              className="text-xs font-medium text-[var(--accent-blue)] hover:underline cursor-pointer"
            >
              + Add Study Task
            </button>
          </div>

          {tasks.length === 0 ? (
            <EmptyState
              compact
              icon={CalendarPlus}
              title={restInfo ? "Scheduled rest day" : "No tasks match this day"}
              description={
                restInfo
                  ? "Daily task goals are paused on scheduled rest days so your streak stays protected."
                  : "Add a study task for this date or adjust your active filters."
              }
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
                  todayKey={todayKey}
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
      )}
    </div>
  );
}
