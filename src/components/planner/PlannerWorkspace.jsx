"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarPlus, Plus } from "lucide-react";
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
import { TASK_STATUS } from "@/lib/constants";
import { useApp } from "@/context/AppProvider";
import { Button } from "@/components/common/Button";
import { Card, CardHeader } from "@/components/common/Card";
import { EmptyState } from "@/components/common/EmptyState";
import { TaskFilters } from "@/components/tasks/TaskFilters";
import { TaskCard } from "@/components/tasks/TaskCard";
import { DeleteTaskDialog } from "@/components/tasks/DeleteTaskDialog";
import { RescheduleTaskModal } from "@/components/tasks/RescheduleTaskModal";
import { CalendarHeader } from "./CalendarHeader";
import { MonthView } from "./MonthView";
import { WeekView } from "./WeekView";
import { DayView } from "./DayView";

const DEFAULT_FILTERS = {
  status: "ALL",
  subjectId: "ALL",
  priority: "ALL",
  search: "",
};

export function PlannerWorkspace() {
  const searchParams = useSearchParams();
  const urlDateParam = searchParams.get("date");

  const {
    tasks,
    subjects,
    subjectMap,
    todayKey,
    settings,
    selectedPlannerDate,
    setSelectedPlannerDate,
    openTaskModal,
    toggleTaskStatus,
    deleteTask,
    rescheduleTask,
  } = useApp();

  const [view, setView] = useState("month");
  const [pickedDate, setPickedDate] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState("default");
  const [deletingTask, setDeletingTask] = useState(null);
  const [reschedulingTask, setReschedulingTask] = useState(null);

  const selectedDate =
    pickedDate ||
    (isValidDateKey(urlDateParam) ? urlDateParam : selectedPlannerDate) ||
    todayKey;

  const selectDate = (dateKey) => {
    setPickedDate(dateKey);
    setSelectedPlannerDate(dateKey);
  };

  const filteredTasks = useMemo(
    () => sortTasks(filterTasks(tasks, filters, todayKey), sortBy),
    [tasks, filters, todayKey, sortBy]
  );

  const tasksByDate = useMemo(
    () => groupTasksByScheduledDate(filteredTasks, sortBy),
    [filteredTasks, sortBy]
  );

  const selectedDateTasks = useMemo(
    () => tasksByDate.get(selectedDate) || [],
    [tasksByDate, selectedDate]
  );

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
      />

      <TaskFilters
        filters={filters}
        sortBy={sortBy}
        subjects={subjects}
        onChange={setFilters}
        onSortChange={setSortBy}
        onReset={() => {
          setFilters(DEFAULT_FILTERS);
          setSortBy("default");
        }}
      />

      {view === "month" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-7">
            <MonthView
              selectedDate={selectedDate}
              todayKey={todayKey}
              startOfWeek={settings.startOfWeek}
              tasksByDate={tasksByDate}
              subjectMap={subjectMap}
              onSelectDate={selectDate}
            />
          </div>

          <div className="xl:col-span-5">
            <Card>
              <CardHeader
                title={formatDisplayDate(selectedDate, settings.dateFormat, {
                  includeWeekday: true,
                })}
                subtitle={`${selectedDateTasks.length} task${
                  selectedDateTasks.length === 1 ? "" : "s"
                } • ${selectedCompletedCount} completed • ${formatDuration(
                  selectedPlannedMinutes
                )}`}
                action={
                  <Button
                    size="sm"
                    onClick={() => openTaskModal({ defaultDate: selectedDate })}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Task
                  </Button>
                }
              />

              {selectedDateTasks.length === 0 ? (
                <EmptyState
                  compact
                  icon={CalendarPlus}
                  title="No tasks scheduled"
                  description="No study tasks match your filters on this date."
                  action={
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        openTaskModal({ defaultDate: selectedDate })
                      }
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
                      dateFormat={settings.dateFormat}
                      onToggle={toggleTaskStatus}
                      onEdit={(t) => openTaskModal({ task: t })}
                      onDelete={setDeletingTask}
                      onReschedule={setReschedulingTask}
                    />
                  ))}
                </div>
              )}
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
            subjectMap={subjectMap}
            onSelectDate={selectDate}
            onToggleTask={toggleTaskStatus}
            onAddTaskForDate={(dateKey) =>
              openTaskModal({ defaultDate: dateKey })
            }
          />

          <Card>
            <CardHeader
              title={`Selected Day: ${formatDisplayDate(
                selectedDate,
                settings.dateFormat,
                { includeWeekday: true }
              )}`}
              subtitle={`${selectedDateTasks.length} task${
                selectedDateTasks.length === 1 ? "" : "s"
              } • ${selectedCompletedCount} completed • ${formatDuration(
                selectedPlannedMinutes
              )}`}
              action={
                <Button
                  size="sm"
                  onClick={() => openTaskModal({ defaultDate: selectedDate })}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Task
                </Button>
              }
            />

            {selectedDateTasks.length === 0 ? (
              <EmptyState
                compact
                icon={CalendarPlus}
                title="No tasks for selected day"
                description="Click any day above or schedule a new task for this date."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedDateTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    subject={subjectMap.get(task.subjectId)}
                    dateFormat={settings.dateFormat}
                    onToggle={toggleTaskStatus}
                    onEdit={(t) => openTaskModal({ task: t })}
                    onDelete={setDeletingTask}
                    onReschedule={setReschedulingTask}
                  />
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {view === "day" && (
        <DayView
          selectedDate={selectedDate}
          todayKey={todayKey}
          dateFormat={settings.dateFormat}
          tasks={selectedDateTasks}
          subjectMap={subjectMap}
          onToggleTask={toggleTaskStatus}
          onEditTask={(t) => openTaskModal({ task: t })}
          onDeleteTask={setDeletingTask}
          onRescheduleTask={setReschedulingTask}
          onAddTask={() => openTaskModal({ defaultDate: selectedDate })}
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
    </div>
  );
}
