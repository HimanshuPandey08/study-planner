"use client";

import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarDays, CalendarPlus, Coffee, ListFilter, Plus } from "lucide-react";
import {
  addDays,
  addMonths,
  formatDisplayDate,
  formatDuration,
  formatDateKey,
  isValidDateKey,
  parseDateKey,
} from "@/lib/date-utils";
import {
  filterTasks,
  groupTasksByScheduledDate,
  sortTasks,
} from "@/lib/task-utils";
import {
  filterEvents,
  groupEventsByDate,
  sortEventsChronologically,
} from "@/lib/event-utils";
import { TASK_STATUS } from "@/lib/constants";
import { useApp } from "@/context/AppProvider";
import { Button } from "@/components/common/Button";
import { Card, CardHeader } from "@/components/common/Card";
import { EmptyState } from "@/components/common/EmptyState";
import { TaskFilters } from "@/components/tasks/TaskFilters";
import { TaskCard } from "@/components/tasks/TaskCard";
import { DeleteTaskDialog } from "@/components/tasks/DeleteTaskDialog";
import { RescheduleTaskModal } from "@/components/tasks/RescheduleTaskModal";
import { EventFilters } from "@/components/events/EventFilters";
import { EventCard } from "@/components/events/EventCard";
import { DeleteEventDialog } from "@/components/events/DeleteEventDialog";
import { DateActionMenu } from "@/components/events/DateActionMenu";
import { RestDayModal } from "@/components/rest-days/RestDayModal";
import { CalendarHeader } from "./CalendarHeader";
import { MonthView } from "./MonthView";
import { WeekView } from "./WeekView";
import { DayView } from "./DayView";

const DEFAULT_TASK_FILTERS = {
  status: "ALL",
  subjectId: "ALL",
  priority: "ALL",
  search: "",
};

const DEFAULT_EVENT_FILTERS = {
  category: "ALL",
  eventStatus: "ALL",
  subjectId: "ALL",
  search: "",
};

export function PlannerWorkspace() {
  const searchParams = useSearchParams();
  const urlDateParam = searchParams.get("date");
  const focusParam = searchParams.get("focus");

  const {
    tasks,
    events,
    subjects,
    subjectMap,
    restDays,
    restInfoByDate,
    todayKey,
    settings,
    selectedPlannerDate,
    setSelectedPlannerDate,
    openTaskModal,
    toggleTaskStatus,
    deleteTask,
    rescheduleTask,
    openEventModal,
    openEventDetails,
    toggleEventStatus,
    deleteEvent,
    createRestDay,
  } = useApp();

  const [view, setView] = useState("month");
  const [pickedDate, setPickedDate] = useState(null);
  const [displayScope, setDisplayScope] = useState("BOTH"); // BOTH | TASKS | EVENTS
  const [filterPanel, setFilterPanel] = useState(
    focusParam === "events" ? "EVENTS" : "TASKS"
  );
  const [showAllEventsDirectory, setShowAllEventsDirectory] = useState(
    focusParam === "events"
  );
  const [taskFilters, setTaskFilters] = useState(DEFAULT_TASK_FILTERS);
  const [eventFilters, setEventFilters] = useState(DEFAULT_EVENT_FILTERS);
  const [sortBy, setSortBy] = useState("default");
  const [deletingTask, setDeletingTask] = useState(null);
  const [deletingEvent, setDeletingEvent] = useState(null);
  const [reschedulingTask, setReschedulingTask] = useState(null);
  const [restModalOpen, setRestModalOpen] = useState(false);

  const dayPanelRef = useRef(null);

  const selectedDate =
    pickedDate ||
    (isValidDateKey(urlDateParam) ? urlDateParam : selectedPlannerDate) ||
    todayKey;

  const selectDate = (dateKey) => {
    setPickedDate(dateKey);
    setSelectedPlannerDate(dateKey);
  };

  const showTasks = displayScope !== "EVENTS";
  const showEvents = displayScope !== "TASKS";

  const filteredTasks = useMemo(
    () => sortTasks(filterTasks(tasks, taskFilters, todayKey), sortBy),
    [tasks, taskFilters, todayKey, sortBy]
  );

  const tasksByDate = useMemo(
    () => groupTasksByScheduledDate(filteredTasks, sortBy),
    [filteredTasks, sortBy]
  );

  const filteredEvents = useMemo(
    () =>
      sortEventsChronologically(
        filterEvents(events, eventFilters, todayKey, subjectMap)
      ),
    [events, eventFilters, todayKey, subjectMap]
  );

  const eventsByDate = useMemo(
    () => groupEventsByDate(filteredEvents),
    [filteredEvents]
  );

  const selectedDateTasks = useMemo(
    () => (showTasks ? tasksByDate.get(selectedDate) || [] : []),
    [showTasks, tasksByDate, selectedDate]
  );

  const selectedDateEvents = useMemo(
    () => (showEvents ? eventsByDate.get(selectedDate) || [] : []),
    [showEvents, eventsByDate, selectedDate]
  );

  const selectedRestInfo = restInfoByDate.get(selectedDate) || null;

  const handlePrev = () => {
    if (view === "day") {
      selectDate(addDays(selectedDate, -1));
    } else if (view === "week") {
      selectDate(addDays(selectedDate, -7));
    } else {
      const { year, monthIndex } = parseDateKey(selectedDate);
      const prevMonth = addMonths(year, monthIndex, -1);
      selectDate(formatDateKey(prevMonth.year, prevMonth.monthIndex, 1));
    }
  };

  const handleNext = () => {
    if (view === "day") {
      selectDate(addDays(selectedDate, 1));
    } else if (view === "week") {
      selectDate(addDays(selectedDate, 7));
    } else {
      const { year, monthIndex } = parseDateKey(selectedDate);
      const nextMonth = addMonths(year, monthIndex, 1);
      selectDate(formatDateKey(nextMonth.year, nextMonth.monthIndex, 1));
    }
  };

  const handleToday = () => {
    selectDate(todayKey);
  };

  const selectedCompletedCount = selectedDateTasks.filter(
    (t) => t.status === TASK_STATUS.COMPLETED
  ).length;
  const selectedPlannedMinutes = selectedDateTasks.reduce(
    (sum, t) => sum + (Number(t.estimatedMinutes) || 0),
    0
  );

  const renderSelectedDayPanelContent = () => (
    <div className="space-y-4">
      {selectedRestInfo && (
        <div className="rounded-xl bg-[var(--accent-purple)]/12 border border-[var(--accent-purple)]/25 px-3.5 py-2.5 flex items-center gap-2 text-xs text-[var(--accent-indigo)] font-medium">
          <Coffee className="h-4 w-4 shrink-0" />
          <span>
            Rest Day Scheduled
            {selectedRestInfo.reason
              ? `: ${selectedRestInfo.reason}`
              : " — daily task goal paused."}
          </span>
        </div>
      )}

      {/* Selected Date Calendar Events */}
      {showEvents && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-[var(--accent-indigo)]" />
              Important Events ({selectedDateEvents.length})
            </h4>
            <button
              type="button"
              onClick={() => openEventModal({ defaultDate: selectedDate })}
              className="text-xs font-medium text-[var(--accent-indigo)] hover:underline cursor-pointer"
            >
              + Add Event
            </button>
          </div>

          {selectedDateEvents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface-secondary)]/55 px-3.5 py-2.5 text-xs text-[var(--text-muted)]">
              No important events on this date.
            </div>
          ) : (
            <div className="space-y-2.5">
              {selectedDateEvents.map((ev) => (
                <EventCard
                  key={ev.id}
                  event={ev}
                  subject={subjectMap.get(ev.subjectId)}
                  todayKey={todayKey}
                  dateFormat={settings.dateFormat}
                  timezone={settings.timezone}
                  showDate={ev.isMultiDay}
                  onOpenDetails={openEventDetails}
                  onToggleStatus={toggleEventStatus}
                  onEdit={(item) => openEventModal({ event: item })}
                  onDelete={setDeletingEvent}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Selected Date Study Tasks */}
      {showTasks && (
        <div
          className={`space-y-2.5 ${
            showEvents ? "pt-3 border-t border-[var(--border-divider)]" : ""
          }`}
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Study Tasks ({selectedDateTasks.length})
            </h4>
            <button
              type="button"
              onClick={() => openTaskModal({ defaultDate: selectedDate })}
              className="text-xs font-medium text-[var(--accent-blue)] hover:underline cursor-pointer"
            >
              + Add Task
            </button>
          </div>

          {selectedDateTasks.length === 0 ? (
            <EmptyState
              compact
              icon={CalendarPlus}
              title={selectedRestInfo ? "Rest day scheduled" : "No study tasks"}
              description={
                selectedRestInfo
                  ? "Your streak is protected on rest days without needing completed tasks."
                  : "No study tasks match your filters on this date."
              }
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => openTaskModal({ defaultDate: selectedDate })}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Schedule Task
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {selectedDateTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  subject={subjectMap.get(task.subjectId)}
                  todayKey={todayKey}
                  dateFormat={settings.dateFormat}
                  onToggle={toggleTaskStatus}
                  onEdit={(t) => openTaskModal({ task: t })}
                  onDelete={setDeletingTask}
                  onReschedule={setReschedulingTask}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <CalendarHeader
        view={view}
        onViewChange={setView}
        selectedDate={selectedDate}
        todayKey={todayKey}
        startOfWeek={settings.startOfWeek}
        dateFormat={settings.dateFormat}
        onPrev={handlePrev}
        onNext={handleNext}
        onToday={handleToday}
        onAddTask={() => openTaskModal({ defaultDate: selectedDate })}
        onAddEvent={() => openEventModal({ defaultDate: selectedDate })}
      />

      {/* Calendar Layer Scope & Filter Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] shadow-2xs"
          role="group"
          aria-label="Calendar display layers"
        >
          {[
            { id: "BOTH", label: "Tasks & Events" },
            { id: "TASKS", label: `Tasks Only (${filteredTasks.length})` },
            { id: "EVENTS", label: `Events Only (${filteredEvents.length})` },
          ].map((opt) => {
            const active = displayScope === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setDisplayScope(opt.id);
                  if (opt.id === "EVENTS") {
                    setFilterPanel("EVENTS");
                  } else if (opt.id === "TASKS") {
                    setFilterPanel("TASKS");
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setFilterPanel("TASKS")}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                filterPanel === "TASKS"
                  ? "bg-[var(--surface-secondary)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <ListFilter className="h-3.5 w-3.5" />
              Task Filters
            </button>
            <button
              type="button"
              onClick={() => setFilterPanel("EVENTS")}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                filterPanel === "EVENTS"
                  ? "bg-[var(--surface-secondary)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Event Filters
            </button>
          </div>

          <Button
            size="sm"
            variant={showAllEventsDirectory ? "primary" : "secondary"}
            onClick={() => setShowAllEventsDirectory((prev) => !prev)}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            {showAllEventsDirectory
              ? "Hide Event List"
              : `All Events (${filteredEvents.length})`}
          </Button>
        </div>
      </div>

      {filterPanel === "TASKS" ? (
        <TaskFilters
          filters={taskFilters}
          sortBy={sortBy}
          subjects={subjects}
          onChange={setTaskFilters}
          onSortChange={setSortBy}
          onReset={() => {
            setTaskFilters(DEFAULT_TASK_FILTERS);
            setSortBy("default");
          }}
        />
      ) : (
        <EventFilters
          filters={eventFilters}
          subjects={subjects}
          onChange={setEventFilters}
          onReset={() => setEventFilters(DEFAULT_EVENT_FILTERS)}
        />
      )}

      {showAllEventsDirectory && (
        <Card>
          <CardHeader
            title={`All Calendar Events (${filteredEvents.length})`}
            subtitle="Search, filter, complete, or jump to any milestone date without affecting study tasks or streaks."
            action={
              <Button
                size="sm"
                onClick={() => openEventModal({ defaultDate: selectedDate })}
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                Add Event
              </Button>
            }
          />
          {filteredEvents.length === 0 ? (
            <EmptyState
              compact
              icon={CalendarDays}
              title="No matching calendar events"
              description="Try clearing event filters or add an exam, assignment deadline, or personal milestone."
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => openEventModal({ defaultDate: selectedDate })}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Event
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredEvents.map((ev) => (
                <EventCard
                  key={ev.id}
                  event={ev}
                  subject={subjectMap.get(ev.subjectId)}
                  todayKey={todayKey}
                  dateFormat={settings.dateFormat}
                  timezone={settings.timezone}
                  onOpenDetails={openEventDetails}
                  onToggleStatus={toggleEventStatus}
                  onEdit={(item) => openEventModal({ event: item })}
                  onDelete={setDeletingEvent}
                />
              ))}
            </div>
          )}
        </Card>
      )}

      {view === "month" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-7">
            <MonthView
              selectedDate={selectedDate}
              todayKey={todayKey}
              startOfWeek={settings.startOfWeek}
              tasksByDate={tasksByDate}
              eventsByDate={eventsByDate}
              subjectMap={subjectMap}
              restInfoByDate={restInfoByDate}
              showTasks={showTasks}
              showEvents={showEvents}
              onSelectDate={selectDate}
              onOpenEventDetails={openEventDetails}
              onAddTaskForDate={(dateKey) =>
                openTaskModal({ defaultDate: dateKey })
              }
              onAddEventForDate={(dateKey) =>
                openEventModal({ defaultDate: dateKey })
              }
              onViewMoreForDate={() => {
                dayPanelRef.current?.scrollIntoView({ behavior: "smooth" });
              }}
            />
          </div>

          <div className="xl:col-span-5" ref={dayPanelRef}>
            <Card>
              <CardHeader
                title={formatDisplayDate(selectedDate, settings.dateFormat, {
                  includeWeekday: true,
                })}
                subtitle={`${selectedDateEvents.length} event${
                  selectedDateEvents.length === 1 ? "" : "s"
                } • ${selectedDateTasks.length} task${
                  selectedDateTasks.length === 1 ? "" : "s"
                } (${selectedCompletedCount} done, ${formatDuration(
                  selectedPlannedMinutes
                )})`}
                action={
                  <div className="flex items-center gap-1.5">
                    {selectedDate >= todayKey && !selectedRestInfo && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setRestModalOpen(true)}
                      >
                        <Coffee className="h-3.5 w-3.5" />
                        Rest Day
                      </Button>
                    )}
                    <DateActionMenu
                      dateKey={selectedDate}
                      label="Add"
                      onAddTask={(dk) => openTaskModal({ defaultDate: dk })}
                      onAddEvent={(dk) => openEventModal({ defaultDate: dk })}
                    />
                  </div>
                }
              />

              {renderSelectedDayPanelContent()}
            </Card>
          </div>
        </div>
      )}

      {view === "week" && (
        <div className="space-y-5">
          <WeekView
            selectedDate={selectedDate}
            todayKey={todayKey}
            startOfWeek={settings.startOfWeek}
            tasksByDate={tasksByDate}
            eventsByDate={eventsByDate}
            subjectMap={subjectMap}
            restInfoByDate={restInfoByDate}
            showTasks={showTasks}
            showEvents={showEvents}
            onSelectDate={selectDate}
            onToggleTask={toggleTaskStatus}
            onOpenEventDetails={openEventDetails}
            onAddTaskForDate={(dateKey) =>
              openTaskModal({ defaultDate: dateKey })
            }
            onAddEventForDate={(dateKey) =>
              openEventModal({ defaultDate: dateKey })
            }
          />

          <Card>
            <CardHeader
              title={`Selected Day: ${formatDisplayDate(
                selectedDate,
                settings.dateFormat,
                { includeWeekday: true }
              )}`}
              subtitle={`${selectedDateEvents.length} event${
                selectedDateEvents.length === 1 ? "" : "s"
              } • ${selectedDateTasks.length} task${
                selectedDateTasks.length === 1 ? "" : "s"
              } • ${selectedCompletedCount} completed • ${formatDuration(
                selectedPlannedMinutes
              )}`}
              action={
                <div className="flex items-center gap-1.5">
                  {selectedDate >= todayKey && !selectedRestInfo && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setRestModalOpen(true)}
                    >
                      <Coffee className="h-3.5 w-3.5" />
                      Rest Day
                    </Button>
                  )}
                  <DateActionMenu
                    dateKey={selectedDate}
                    label="Add"
                    onAddTask={(dk) => openTaskModal({ defaultDate: dk })}
                    onAddEvent={(dk) => openEventModal({ defaultDate: dk })}
                  />
                </div>
              }
            />

            {renderSelectedDayPanelContent()}
          </Card>
        </div>
      )}

      {view === "day" && (
        <DayView
          selectedDate={selectedDate}
          todayKey={todayKey}
          dateFormat={settings.dateFormat}
          timezone={settings.timezone}
          tasks={selectedDateTasks}
          events={selectedDateEvents}
          subjectMap={subjectMap}
          restInfo={selectedRestInfo}
          showTasks={showTasks}
          showEvents={showEvents}
          onToggleTask={toggleTaskStatus}
          onEditTask={(t) => openTaskModal({ task: t })}
          onDeleteTask={setDeletingTask}
          onRescheduleTask={setReschedulingTask}
          onOpenEventDetails={openEventDetails}
          onToggleEventStatus={toggleEventStatus}
          onEditEvent={(ev) => openEventModal({ event: ev })}
          onDeleteEvent={setDeletingEvent}
          onAddTask={() => openTaskModal({ defaultDate: selectedDate })}
          onAddEvent={() => openEventModal({ defaultDate: selectedDate })}
          onScheduleRestDay={() => setRestModalOpen(true)}
        />
      )}

      <DeleteTaskDialog
        task={deletingTask}
        isOpen={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={async () => {
          if (deletingTask) {
            await deleteTask(deletingTask.id);
            setDeletingTask(null);
          }
        }}
      />

      <DeleteEventDialog
        event={deletingEvent}
        isOpen={Boolean(deletingEvent)}
        onClose={() => setDeletingEvent(null)}
        onConfirm={async () => {
          if (deletingEvent) {
            await deleteEvent(deletingEvent.id);
            setDeletingEvent(null);
          }
        }}
      />

      <RescheduleTaskModal
        task={reschedulingTask}
        isOpen={Boolean(reschedulingTask)}
        todayKey={todayKey}
        dateFormat={settings.dateFormat}
        onClose={() => setReschedulingTask(null)}
        onConfirm={async (taskId, newDate) => {
          await rescheduleTask(taskId, newDate);
          selectDate(newDate);
        }}
      />

      <RestDayModal
        isOpen={restModalOpen}
        onClose={() => setRestModalOpen(false)}
        defaultDate={selectedDate}
        todayKey={todayKey}
        allRestDays={restDays}
        onSave={createRestDay}
      />
    </div>
  );
}
