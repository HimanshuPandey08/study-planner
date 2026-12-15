"use client";

import {
  CalendarDays,
  Check,
  Clock,
  Pencil,
  Trash2,
} from "lucide-react";
import { formatDisplayDate } from "@/lib/date-utils";
import {
  formatEventTimeRange,
  getEventCategoryMeta,
  getEventDisplayState,
  isEventActionable,
} from "@/lib/event-utils";
import { Badge } from "@/components/common/Badge";
import { EventCategoryIcon } from "./EventCategoryIcon";

export function EventCard({
  event,
  subject = null,
  todayKey = null,
  dateFormat = "MMM D, YYYY",
  timezone = null,
  showDate = true,
  onOpenDetails,
  onToggleStatus,
  onEdit,
  onDelete,
}) {
  const meta = getEventCategoryMeta(event.category);
  const displayState = getEventDisplayState(event, todayKey);
  const isCompleted = displayState === "COMPLETED";
  const isOverdue = displayState === "OVERDUE";
  const isPast = displayState === "PAST";
  const showCheckbox = isEventActionable(event);

  const dateText = event.isMultiDay
    ? `${formatDisplayDate(event.startDate, dateFormat)} – ${formatDisplayDate(
        event.endDate,
        dateFormat
      )}`
    : formatDisplayDate(event.startDate, dateFormat);

  const timeText = formatEventTimeRange(event, timezone, {
    includeTimezone: !event.isAllDay,
  });

  return (
    <div
      onClick={() => onOpenDetails?.(event)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpenDetails?.(event);
        }
      }}
      className={`group rounded-2xl border p-3.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
        isCompleted
          ? "bg-[var(--surface-secondary)]/75 border-[var(--border-subtle)]"
          : isOverdue
          ? "bg-[#E5486D]/[0.04] border-[#E5486D]/35 hover:border-[#E5486D]/55"
          : "bg-[var(--surface)] border-[var(--border-subtle)] hover:border-[var(--border-hover)] shadow-[var(--card-shadow)]"
      }`}
    >
      <div className="flex items-start gap-3">
        {showCheckbox ? (
          <button
            type="button"
            role="checkbox"
            aria-checked={isCompleted}
            aria-label={
              isCompleted
                ? `Mark "${event.title}" incomplete`
                : `Mark "${event.title}" completed`
            }
            onClick={(e) => {
              e.stopPropagation();
              onToggleStatus?.(event);
            }}
            className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              isCompleted
                ? "bg-[var(--accent-green)] border-[var(--accent-green)] text-white"
                : "bg-[var(--surface)] border-[var(--border-checkbox)] hover:border-[var(--accent-blue)]"
            }`}
          >
            {isCompleted && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
          </button>
        ) : (
          <div
            className="mt-0.5 h-6 w-6 rounded-lg flex items-center justify-center shrink-0 border"
            style={{
              borderColor: `${meta.dotColor}40`,
              backgroundColor: `${meta.dotColor}18`,
              color: meta.dotColor,
            }}
          >
            <EventCategoryIcon category={event.category} className="h-3.5 w-3.5" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h4
              className={`text-sm font-semibold leading-snug break-words ${
                isCompleted
                  ? "line-through text-[var(--text-muted)]"
                  : "text-[var(--text-primary)]"
              }`}
            >
              {event.title}
            </h4>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {isOverdue && (
                <Badge className="bg-[#E5486D]/12 text-[#C92A4E] dark:text-[#FF8FA3] border-[#E5486D]/30">
                  Overdue
                </Badge>
              )}
              {isPast && !isOverdue && (
                <Badge className="bg-[var(--surface-muted)] text-[var(--text-muted)] border-[var(--border-subtle)]">
                  Past
                </Badge>
              )}
              {isCompleted && (
                <Badge className="bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25">
                  Completed
                </Badge>
              )}
              <Badge className={meta.badgeClass}>
                <EventCategoryIcon category={event.category} className="h-3 w-3" />
                {meta.label}
              </Badge>
            </div>
          </div>

          {event.description && (
            <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
              {event.description}
            </p>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            {showDate && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                {dateText}
              </span>
            )}

            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              {timeText}
            </span>

            {subject && (
              <Badge
                dotColor={subject.color}
                className="bg-[var(--surface-secondary)] text-[var(--text-primary)] border-[var(--border-subtle)]"
              >
                {subject.name}
              </Badge>
            )}
          </div>

          {(onEdit || onDelete) && (
            <div
              className="mt-3 pt-2 border-t border-[var(--border-divider)] flex items-center gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(event)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(event)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[var(--accent-pink-text)] hover:bg-[var(--accent-pink)]/12 transition-colors cursor-pointer ml-auto"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
