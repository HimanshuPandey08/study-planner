import {
  EVENT_CATEGORIES,
  EVENT_CATEGORY_META,
  EVENT_STATUS,
} from "./constants.js";
import { addDays, diffDays, isValidDateKey } from "./date-utils.js";

export const MAX_EVENT_SPAN_DAYS = 730;
export const MAX_EVENT_TITLE_LENGTH = 140;
export const MAX_EVENT_DESCRIPTION_LENGTH = 1000;

export function isValidTimeString(value) {
  return (
    typeof value === "string" && /^([01]\d|2[0-3]):([0-5]\d)$/.test(value.trim())
  );
}

export function formatEventTime(timeStr) {
  if (!isValidTimeString(timeStr)) return "";
  const [hStr, mStr] = timeStr.trim().split(":");
  const hour24 = Number(hStr);
  const minute = Number(mStr);
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
}

export function getShortTimezoneLabel(timezone) {
  if (!timezone) return "";
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      timeZoneName: "short",
    }).formatToParts(new Date());
    return parts.find((p) => p.type === "timeZoneName")?.value || timezone;
  } catch {
    return timezone;
  }
}

export function formatEventTimeRange(
  event,
  timezone = null,
  { includeTimezone = false } = {}
) {
  if (!event || event.isAllDay || !event.startTime) {
    return "All day";
  }
  const startLabel = formatEventTime(event.startTime);
  const endLabel = event.endTime ? formatEventTime(event.endTime) : "";
  const rangeText = endLabel ? `${startLabel} – ${endLabel}` : startLabel;
  if (!includeTimezone || !timezone) return rangeText;
  const tzLabel = getShortTimezoneLabel(timezone);
  return tzLabel ? `${rangeText} (${tzLabel})` : rangeText;
}

export function getEventCategoryMeta(category) {
  return EVENT_CATEGORY_META[category] || EVENT_CATEGORY_META.OTHER;
}

export function isEventActionable(event) {
  if (!event) return false;
  const meta = getEventCategoryMeta(event.category);
  return Boolean(
    meta.actionable ||
      event.status === EVENT_STATUS.PENDING ||
      event.status === EVENT_STATUS.COMPLETED
  );
}

export function isEventOverdue(event, todayKey) {
  if (!event || !todayKey) return false;
  const meta = getEventCategoryMeta(event.category);
  if (!meta.supportsOverdue) return false;
  if (event.status === EVENT_STATUS.COMPLETED) return false;
  const effectiveEnd = event.endDate || event.startDate;
  return Boolean(effectiveEnd && effectiveEnd < todayKey);
}

export function isEventPast(event, todayKey) {
  if (!event || !todayKey) return false;
  const effectiveEnd = event.endDate || event.startDate;
  return Boolean(effectiveEnd && effectiveEnd < todayKey);
}

export function getEventDisplayState(event, todayKey) {
  if (!event) return "INFO";
  if (event.status === EVENT_STATUS.COMPLETED) return "COMPLETED";
  if (isEventOverdue(event, todayKey)) return "OVERDUE";
  if (isEventPast(event, todayKey)) return "PAST";
  if (isEventActionable(event)) return "PENDING";
  return "INFO";
}

export function validateEventInput(input, subjects = []) {
  const errors = {};

  const title = typeof input?.title === "string" ? input.title.trim() : "";
  if (!title) {
    errors.title = "Event title is required.";
  } else if (title.length > MAX_EVENT_TITLE_LENGTH) {
    errors.title = `Event title must be ${MAX_EVENT_TITLE_LENGTH} characters or fewer.`;
  }

  const description =
    typeof input?.description === "string" ? input.description.trim() : "";
  if (description.length > MAX_EVENT_DESCRIPTION_LENGTH) {
    errors.description = `Description must be ${MAX_EVENT_DESCRIPTION_LENGTH} characters or fewer.`;
  }

  const category = input?.category || EVENT_CATEGORIES.OTHER;
  if (!EVENT_CATEGORY_META[category]) {
    errors.category = "Please select a valid event category.";
  }

  const startDate =
    typeof input?.startDate === "string" ? input.startDate.trim() : "";
  const rawEndDate =
    typeof input?.endDate === "string" && input.endDate.trim()
      ? input.endDate.trim()
      : startDate;

  if (!isValidDateKey(startDate)) {
    errors.startDate = "Please select a valid start date.";
  }
  if (!isValidDateKey(rawEndDate)) {
    errors.endDate = "Please select a valid end date.";
  }
  if (!errors.startDate && !errors.endDate) {
    if (rawEndDate < startDate) {
      errors.endDate = "End date cannot be earlier than start date.";
    } else if (diffDays(rawEndDate, startDate) + 1 > MAX_EVENT_SPAN_DAYS) {
      errors.endDate = `Event duration cannot exceed ${MAX_EVENT_SPAN_DAYS} days.`;
    }
  }

  const rawStartTime =
    typeof input?.startTime === "string" ? input.startTime.trim() : "";
  const rawEndTime =
    typeof input?.endTime === "string" ? input.endTime.trim() : "";

  const isAllDay =
    input?.isAllDay !== undefined
      ? Boolean(input.isAllDay)
      : !rawStartTime && !rawEndTime;

  let startTime = null;
  let endTime = null;

  if (!isAllDay) {
    if (!rawStartTime) {
      errors.startTime = "Start time is required when All-day is disabled.";
    } else if (!isValidTimeString(rawStartTime)) {
      errors.startTime = "Please enter a valid start time (HH:MM).";
    } else {
      startTime = rawStartTime;
    }

    if (rawEndTime) {
      if (!isValidTimeString(rawEndTime)) {
        errors.endTime = "Please enter a valid end time (HH:MM).";
      } else {
        endTime = rawEndTime;
      }
    }

    if (
      !errors.startTime &&
      !errors.endTime &&
      !errors.startDate &&
      !errors.endDate &&
      startTime &&
      endTime &&
      startDate === rawEndDate &&
      endTime < startTime
    ) {
      errors.endTime = "End time cannot be earlier than start time on the same day.";
    }
  }

  const subjectId = input?.subjectId || null;
  if (subjectId) {
    const exists = subjects.some((s) => s.id === subjectId);
    if (!exists) {
      errors.subjectId = "Please select a valid subject.";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      title,
      description: description || null,
      category: EVENT_CATEGORY_META[category] ? category : EVENT_CATEGORIES.OTHER,
      startDate,
      endDate: rawEndDate,
      isAllDay,
      startTime: isAllDay ? null : startTime,
      endTime: isAllDay ? null : endTime,
      subjectId,
    },
  };
}

export function sortEventsChronologically(events = []) {
  return [...events].sort((a, b) => {
    if (a.startDate !== b.startDate) {
      return a.startDate.localeCompare(b.startDate);
    }
    const aAll = a.isAllDay || !a.startTime;
    const bAll = b.isAllDay || !b.startTime;
    if (aAll !== bAll) return aAll ? -1 : 1;
    if ((a.startTime || "") !== (b.startTime || "")) {
      return (a.startTime || "").localeCompare(b.startTime || "");
    }
    if (a.endDate !== b.endDate) {
      return a.endDate.localeCompare(b.endDate);
    }
    return (a.title || "").localeCompare(b.title || "", undefined, {
      sensitivity: "base",
    });
  });
}

export function expandEventDates(event) {
  if (!event || !isValidDateKey(event.startDate)) return [];
  const end = isValidDateKey(event.endDate) ? event.endDate : event.startDate;
  if (end < event.startDate) return [event.startDate];
  const span = Math.min(diffDays(end, event.startDate) + 1, MAX_EVENT_SPAN_DAYS);
  const dates = [];
  for (let i = 0; i < span; i += 1) {
    dates.push(addDays(event.startDate, i));
  }
  return dates;
}

export function groupEventsByDate(events = []) {
  const map = new Map();
  const sorted = sortEventsChronologically(events);

  for (const event of sorted) {
    const dates = expandEventDates(event);
    for (const dateKey of dates) {
      const bucket = map.get(dateKey);
      if (bucket) {
        bucket.push(event);
      } else {
        map.set(dateKey, [event]);
      }
    }
  }
  return map;
}

export function filterEvents(
  events = [],
  filters = {},
  todayKey = null,
  subjectMap = null
) {
  const {
    category = "ALL",
    eventStatus = "ALL",
    subjectId = "ALL",
    search = "",
  } = filters;
  const query = search.trim().toLowerCase();

  return events.filter((event) => {
    if (category !== "ALL" && event.category !== category) {
      return false;
    }

    if (eventStatus === "COMPLETED") {
      if (event.status !== EVENT_STATUS.COMPLETED) return false;
    } else if (eventStatus === "OVERDUE") {
      if (!isEventOverdue(event, todayKey)) return false;
    } else if (eventStatus === "PENDING") {
      if (event.status !== EVENT_STATUS.PENDING) return false;
    }

    if (subjectId === "UNASSIGNED") {
      if (event.subjectId) return false;
    } else if (subjectId !== "ALL" && event.subjectId !== subjectId) {
      return false;
    }

    if (query) {
      const categoryLabel = getEventCategoryMeta(event.category).label;
      const subjectName = subjectMap?.get(event.subjectId)?.name || "";
      const hay = `${event.title || ""} ${event.description || ""} ${categoryLabel} ${subjectName}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    return true;
  });
}

export function getUpcomingDashboardEvents(events = [], todayKey, limit = 5) {
  if (!todayKey || !Array.isArray(events)) return [];

  const relevant = events.filter((event) => {
    if (event.status === EVENT_STATUS.COMPLETED) return false;
    const endDate = event.endDate || event.startDate;
    if (endDate >= todayKey) return true;
    return isEventOverdue(event, todayKey);
  });

  return sortEventsChronologically(relevant)
    .slice(0, limit)
    .map((event) => {
      const overdue = isEventOverdue(event, todayKey);
      const endDate = event.endDate || event.startDate;
      const daysRemaining = overdue
        ? diffDays(endDate, todayKey)
        : event.startDate <= todayKey
        ? 0
        : diffDays(event.startDate, todayKey);

      return {
        ...event,
        isOverdue: overdue,
        daysRemaining,
      };
    });
}
