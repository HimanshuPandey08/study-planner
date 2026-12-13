"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, Clock } from "lucide-react";
import {
  addDays,
  formatDisplayDate,
  formatDuration,
} from "@/lib/date-utils";
import { useApp } from "@/context/AppProvider";
import { Card, CardHeader } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { EmptyState } from "@/components/common/EmptyState";

export function UpcomingTasks() {
  const {
    todayKey,
    dashboardStats,
    subjectMap,
    settings,
    setSelectedPlannerDate,
  } = useApp();

  const tomorrowKey = addDays(todayKey, 1);
  const upcoming = dashboardStats.upcomingTasks.slice(0, 5);

  return (
    <Card>
      <CardHeader
        title="Upcoming Tasks"
        subtitle="Next scheduled study sessions"
        action={
          <Link
            href="/planner"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-blue)] hover:underline"
          >
            Open Planner
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {upcoming.length === 0 ? (
        <EmptyState
          compact
          icon={CalendarDays}
          title="No upcoming tasks scheduled"
          description="Plan ahead in the Study Planner to stay ready for upcoming deadlines."
        />
      ) : (
        <div className="space-y-2.5">
          {upcoming.map((task) => {
            const subject = subjectMap.get(task.subjectId);
            const dateLabel =
              task.scheduledDate === tomorrowKey
                ? "Tomorrow"
                : formatDisplayDate(task.scheduledDate, settings.dateFormat);

            return (
              <Link
                key={task.id}
                href={`/planner?date=${task.scheduledDate}`}
                onClick={() => setSelectedPlannerDate(task.scheduledDate)}
                className="block rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/70 hover:bg-[var(--surface)] hover:border-[var(--accent-blue)]/45 p-3 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-[var(--text-primary)] leading-snug line-clamp-1">
                    {task.title}
                  </p>
                  <span className="text-[11px] font-semibold text-[var(--accent-blue)] bg-[var(--accent-blue)]/12 px-2 py-0.5 rounded-full shrink-0">
                    {dateLabel}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  {subject ? (
                    <Badge
                      dotColor={subject.color}
                      className="bg-[var(--surface)] text-[var(--text-primary)] border-[var(--border-subtle)]"
                    >
                      {subject.name}
                    </Badge>
                  ) : (
                    <span />
                  )}

                  <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                    <Clock className="h-3 w-3 text-[var(--text-muted)]" />
                    {formatDuration(task.estimatedMinutes)}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </Card>
  );
}
