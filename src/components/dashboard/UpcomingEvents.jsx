"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, CalendarPlus, Clock } from "lucide-react";
import { addDays, formatDisplayDate } from "@/lib/date-utils";
import {
  formatEventTimeRange,
  getEventCategoryMeta,
  getUpcomingDashboardEvents,
} from "@/lib/event-utils";
import { useApp } from "@/context/AppProvider";
import { Card, CardHeader } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { EventCategoryIcon } from "@/components/events/EventCategoryIcon";

export function UpcomingEvents() {
  const {
    events,
    todayKey,
    settings,
    openEventDetails,
    openEventModal,
  } = useApp();

  const tomorrowKey = addDays(todayKey, 1);

  const upcoming = useMemo(
    () => getUpcomingDashboardEvents(events, todayKey, 5),
    [events, todayKey]
  );

  const getCountdownLabel = (event) => {
    if (event.isOverdue) {
      const missedDays = Math.abs(event.daysRemaining);
      return missedDays === 1 ? "1d overdue" : `${missedDays}d overdue`;
    }
    if (event.startDate < todayKey && event.endDate >= todayKey) {
      return "Ongoing";
    }
    if (event.daysRemaining === 0) return "Today";
    if (event.daysRemaining === 1 || event.startDate === tomorrowKey) {
      return "Tomorrow";
    }
    return `In ${event.daysRemaining}d`;
  };

  return (
    <Card>
      <CardHeader
        title="Upcoming Events"
        subtitle="Exams, deadlines, and key dates"
        action={
          <Link
            href="/planner?focus=events"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-blue)] hover:underline shrink-0"
          >
            View All Events
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {upcoming.length === 0 ? (
        <EmptyState
          compact
          icon={CalendarDays}
          title="No upcoming events"
          description="Add exams, assignment deadlines, or personal milestones without affecting your study streaks."
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => openEventModal({ defaultDate: todayKey })}
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Add Event
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {upcoming.map((ev) => {
            const meta = getEventCategoryMeta(ev.category);
            const countdown = getCountdownLabel(ev);
            const dateLabel = ev.isMultiDay
              ? `${formatDisplayDate(ev.startDate, settings.dateFormat)} – ${formatDisplayDate(
                  ev.endDate,
                  settings.dateFormat
                )}`
              : formatDisplayDate(ev.startDate, settings.dateFormat);

            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => openEventDetails(ev)}
                className={`w-full text-left block rounded-xl border border-l-[3px] p-3 transition-all cursor-pointer ${
                  ev.isOverdue
                    ? "bg-[#E5486D]/[0.04] border-[#E5486D]/30 hover:border-[#E5486D]/55"
                    : "border-[var(--border-subtle)] bg-[var(--surface-secondary)]/70 hover:bg-[var(--surface)] hover:border-[var(--accent-blue)]/45"
                }`}
                style={{ borderLeftColor: meta.dotColor }}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-[var(--text-primary)] leading-snug line-clamp-1">
                    {ev.title}
                  </p>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      ev.isOverdue
                        ? "bg-[#E5486D]/14 text-[#C92A4E] dark:text-[#FF8FA3]"
                        : ev.daysRemaining === 0
                        ? "bg-[var(--accent-indigo)]/15 text-[var(--accent-indigo)]"
                        : "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)]"
                    }`}
                  >
                    {countdown}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <Badge className={meta.badgeClass}>
                    <EventCategoryIcon category={ev.category} className="h-3 w-3" />
                    {meta.label}
                  </Badge>

                  <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <span>{dateLabel}</span>
                    {!ev.isAllDay && ev.startTime && (
                      <span className="inline-flex items-center gap-0.5 text-[var(--text-muted)]">
                        <Clock className="h-3 w-3" />
                        {formatEventTimeRange(ev)}
                      </span>
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}
