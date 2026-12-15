"use client";

import { useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { formatDisplayDate } from "@/lib/date-utils";
import {
  formatEventTimeRange,
  getEventCategoryMeta,
  getEventDisplayState,
} from "@/lib/event-utils";
import { useApp } from "@/context/AppProvider";
import { Modal } from "@/components/common/Modal";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EventCategoryIcon } from "./EventCategoryIcon";
import { DeleteEventDialog } from "./DeleteEventDialog";

const STATUS_BADGE_MAP = {
  COMPLETED: {
    label: "Completed",
    className:
      "bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/28",
  },
  OVERDUE: {
    label: "Overdue",
    className:
      "bg-[#E5486D]/12 text-[#C92A4E] dark:text-[#FF8FA3] border-[#E5486D]/30",
  },
  PENDING: {
    label: "Pending",
    className:
      "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25",
  },
  PAST: {
    label: "Past Event",
    className:
      "bg-[var(--surface-muted)] text-[var(--text-muted)] border-[var(--border-subtle)]",
  },
  INFO: {
    label: "Scheduled",
    className:
      "bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
  },
};

export function EventDetailsModal() {
  const {
    viewingEvent,
    closeEventDetails,
    openEventModal,
    toggleEventStatus,
    deleteEvent,
    subjectMap,
    todayKey,
    settings,
  } = useApp();

  const [toggling, setToggling] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  if (!viewingEvent) return null;

  const meta = getEventCategoryMeta(viewingEvent.category);
  const subject = subjectMap.get(viewingEvent.subjectId) || null;
  const displayState = getEventDisplayState(viewingEvent, todayKey);
  const statusMeta = STATUS_BADGE_MAP[displayState] || STATUS_BADGE_MAP.INFO;
  const isCompleted = displayState === "COMPLETED";

  const formattedStart = formatDisplayDate(
    viewingEvent.startDate,
    settings.dateFormat,
    { includeWeekday: true }
  );
  const formattedEnd = viewingEvent.isMultiDay
    ? formatDisplayDate(viewingEvent.endDate, settings.dateFormat, {
        includeWeekday: true,
      })
    : null;

  const timeText = formatEventTimeRange(viewingEvent, settings.timezone, {
    includeTimezone: true,
  });

  const handleToggleStatus = async () => {
    if (toggling) return;
    setToggling(true);
    try {
      await toggleEventStatus(viewingEvent);
    } finally {
      setToggling(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={Boolean(viewingEvent) && !confirmDeleteOpen}
        onClose={closeEventDetails}
        title="Event Details"
        subtitle="Calendar milestone — tracked separately from daily study tasks and streaks."
        maxWidth="max-w-lg"
      >
        <div className="space-y-4">
          {/* Category + Status Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge className={meta.badgeClass}>
              <EventCategoryIcon
                category={viewingEvent.category}
                className="h-3.5 w-3.5"
              />
              {meta.label}
            </Badge>

            <Badge className={statusMeta.className}>{statusMeta.label}</Badge>
          </div>

          <h3
            className={`text-lg font-bold tracking-tight break-words ${
              isCompleted
                ? "line-through text-[var(--text-muted)]"
                : "text-[var(--text-primary)]"
            }`}
          >
            {viewingEvent.title}
          </h3>

          {/* Schedule Info Box */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/75 p-3.5 space-y-2.5 text-xs">
            <div className="flex items-start gap-2.5 text-[var(--text-primary)]">
              <CalendarDays className="h-4 w-4 text-[var(--accent-blue)] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  {formattedEnd
                    ? `${formattedStart} → ${formattedEnd}`
                    : formattedStart}
                </p>
                {viewingEvent.isMultiDay && (
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    Multi-day event
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
              <Clock className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
              <span>
                {viewingEvent.isAllDay ? "All-day event" : timeText}
              </span>
            </div>

            {subject && (
              <div className="pt-1">
                <Badge
                  dotColor={subject.color}
                  className="bg-[var(--surface)] text-[var(--text-primary)] border-[var(--border-subtle)]"
                >
                  {subject.name}
                </Badge>
              </div>
            )}
          </div>

          {viewingEvent.description && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                Details & Notes
              </p>
              <p className="text-sm text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed break-words">
                {viewingEvent.description}
              </p>
            </div>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant={isCompleted ? "secondary" : "primary"}
                onClick={handleToggleStatus}
                disabled={toggling}
              >
                {isCompleted ? (
                  <>
                    <RotateCcw className="h-3.5 w-3.5" />
                    {toggling ? "Updating..." : "Mark Incomplete"}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {toggling ? "Updating..." : "Mark Completed"}
                  </>
                )}
              </Button>

              <Button
                size="sm"
                variant="secondary"
                onClick={() => openEventModal({ event: viewingEvent })}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Event
              </Button>
            </div>

            <Button
              size="sm"
              variant="danger"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      <DeleteEventDialog
        event={viewingEvent}
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={async () => {
          await deleteEvent(viewingEvent.id);
          setConfirmDeleteOpen(false);
        }}
      />
    </>
  );
}
