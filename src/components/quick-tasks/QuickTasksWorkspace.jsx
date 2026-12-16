"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ListChecks,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  PRIORITIES,
  QUICK_TASK_CATEGORY_OPTIONS,
  QUICK_TASK_STATUS,
} from "@/lib/constants";
import {
  filterQuickTasks,
  getQuickTaskCounts,
  isQuickTaskDueToday,
  isQuickTaskOverdue,
  isQuickTaskUpcoming,
  sortQuickTasks,
} from "@/lib/quick-task-utils";
import { useApp } from "@/context/AppProvider";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { QuickTaskItem } from "./QuickTaskItem";
import { DeleteQuickTaskDialog } from "./DeleteQuickTaskDialog";

const DEFAULT_FILTERS = {
  status: "ALL",
  category: "ALL",
  priority: "ALL",
  search: "",
};

export function QuickTasksWorkspace() {
  const {
    quickTasks,
    todayKey,
    settings,
    openQuickTaskModal,
    toggleQuickTaskStatus,
    deleteQuickTask,
  } = useApp();

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [deletingQuickTask, setDeletingQuickTask] = useState(null);

  const counts = useMemo(
    () => getQuickTaskCounts(quickTasks, todayKey),
    [quickTasks, todayKey]
  );

  const filteredSorted = useMemo(() => {
    const filtered = filterQuickTasks(quickTasks, filters, todayKey);
    return sortQuickTasks(filtered, todayKey);
  }, [quickTasks, filters, todayKey]);

  const overdueSection = useMemo(
    () => filteredSorted.filter((qt) => isQuickTaskOverdue(qt, todayKey)),
    [filteredSorted, todayKey]
  );

  const dueTodaySection = useMemo(
    () => filteredSorted.filter((qt) => isQuickTaskDueToday(qt, todayKey)),
    [filteredSorted, todayKey]
  );

  const upcomingSection = useMemo(
    () => filteredSorted.filter((qt) => isQuickTaskUpcoming(qt, todayKey)),
    [filteredSorted, todayKey]
  );

  const completedSection = useMemo(
    () =>
      filteredSorted.filter(
        (qt) => qt.status === QUICK_TASK_STATUS.COMPLETED
      ),
    [filteredSorted]
  );

  const hasActiveFilter =
    filters.status !== "ALL" ||
    filters.category !== "ALL" ||
    filters.priority !== "ALL" ||
    Boolean(filters.search?.trim());

  const statusTabs = [
    { value: "ALL", label: `All (${counts.total})` },
    { value: QUICK_TASK_STATUS.PENDING, label: `Pending (${counts.pending})` },
    { value: "OVERDUE", label: `Overdue (${counts.overdue})` },
    { value: "TODAY", label: `Due Today (${counts.dueToday})` },
    { value: "UPCOMING", label: `Upcoming (${counts.upcoming})` },
    {
      value: QUICK_TASK_STATUS.COMPLETED,
      label: `Completed (${counts.completed})`,
    },
  ];

  const renderList = (items) => (
    <div className="space-y-2.5">
      {items.map((item) => (
        <QuickTaskItem
          key={item.id}
          quickTask={item}
          todayKey={todayKey}
          dateFormat={settings.dateFormat}
          timezone={settings.timezone}
          onToggle={toggleQuickTaskStatus}
          onEdit={(qt) => openQuickTaskModal({ quickTask: qt })}
          onDelete={setDeletingQuickTask}
        />
      ))}
    </div>
  );

  const showGroupedSections =
    filters.status === "ALL" || filters.status === QUICK_TASK_STATUS.PENDING;

  return (
    <div className="space-y-5">
      {/* Header Summary Bar */}
      <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 shadow-[var(--card-shadow)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Date-Based Personal To-Dos
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--text-primary)]">
              {counts.pending}
            </span>
            <span className="text-sm text-[var(--text-secondary)]">
              pending • {counts.overdue} overdue • {counts.dueToday} due today •{" "}
              {counts.completed} completed
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Shown on your Study Planner calendar on each due date — completely independent of academic streaks and daily study goals.
          </p>
        </div>

        <Button
          onClick={() => openQuickTaskModal({ defaultDate: todayKey })}
          className="shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Quick Task
        </Button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-3.5 shadow-[var(--card-shadow)]">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)]"
            role="tablist"
            aria-label="Filter quick tasks by status"
          >
            {statusTabs.map((tab) => {
              const active = filters.status === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilters({ ...filters, status: tab.value })}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs border border-[var(--border-subtle)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full xl:w-64">
            <Search className="h-3.5 w-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search quick tasks"
              value={filters.search}
              onChange={(e) =>
                setFilters({ ...filters, search: e.target.value })
              }
              placeholder="Search quick tasks..."
              className="w-full h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter quick tasks by category"
            value={filters.category}
            onChange={(e) =>
              setFilters({ ...filters, category: e.target.value })
            }
            className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
          >
            <option value="ALL">All Categories</option>
            {QUICK_TASK_CATEGORY_OPTIONS.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter quick tasks by priority"
            value={filters.priority}
            onChange={(e) =>
              setFilters({ ...filters, priority: e.target.value })
            }
            className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
          >
            <option value="ALL">All Priorities</option>
            <option value={PRIORITIES.HIGH}>High Priority</option>
            <option value={PRIORITIES.MEDIUM}>Medium Priority</option>
            <option value={PRIORITIES.LOW}>Low Priority</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-secondary)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Sections */}
      {filteredSorted.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title={
            hasActiveFilter
              ? "No quick tasks match your filters"
              : "No quick tasks yet"
          }
          description={
            hasActiveFilter
              ? "Clear filters or search terms to see your other personal tasks."
              : "Add dated personal errands, calls, bills, or reminders — they appear on your calendar without affecting study streaks."
          }
          action={
            hasActiveFilter ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setFilters(DEFAULT_FILTERS)}
              >
                Clear Filters
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => openQuickTaskModal({ defaultDate: todayKey })}
              >
                <Plus className="h-4 w-4" />
                Add Quick Task
              </Button>
            )
          }
        />
      ) : showGroupedSections ? (
        <div className="space-y-6">
          {overdueSection.length > 0 && (
            <section aria-labelledby="qt-overdue-heading" className="space-y-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-[#E5486D] dark:text-[#FF8FA3]" />
                <h2
                  id="qt-overdue-heading"
                  className="text-sm font-bold text-[#C92A4E] dark:text-[#FF8FA3]"
                >
                  Overdue ({overdueSection.length})
                </h2>
              </div>
              {renderList(overdueSection)}
            </section>
          )}

          {dueTodaySection.length > 0 && (
            <section aria-labelledby="qt-today-heading" className="space-y-3">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[var(--accent-blue)]" />
                <h2
                  id="qt-today-heading"
                  className="text-sm font-bold text-[var(--text-primary)]"
                >
                  Due Today ({dueTodaySection.length})
                </h2>
              </div>
              {renderList(dueTodaySection)}
            </section>
          )}

          {upcomingSection.length > 0 && (
            <section
              aria-labelledby="qt-upcoming-heading"
              className="space-y-3"
            >
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[var(--accent-orange)]" />
                <h2
                  id="qt-upcoming-heading"
                  className="text-sm font-bold text-[var(--text-primary)]"
                >
                  Upcoming ({upcomingSection.length})
                </h2>
              </div>
              {renderList(upcomingSection)}
            </section>
          )}

          {filters.status === "ALL" && completedSection.length > 0 && (
            <section
              aria-labelledby="qt-completed-heading"
              className="space-y-3"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[var(--accent-green)]" />
                <h2
                  id="qt-completed-heading"
                  className="text-sm font-bold text-[var(--text-secondary)]"
                >
                  Completed ({completedSection.length})
                </h2>
              </div>
              {renderList(completedSection)}
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-3">{renderList(filteredSorted)}</div>
      )}

      <DeleteQuickTaskDialog
        quickTask={deletingQuickTask}
        isOpen={Boolean(deletingQuickTask)}
        onClose={() => setDeletingQuickTask(null)}
        onConfirm={async () => {
          if (deletingQuickTask) {
            await deleteQuickTask(deletingQuickTask.id);
            setDeletingQuickTask(null);
          }
        }}
      />
    </div>
  );
}
