import { addDays, diffDays, isValidDateKey } from "./date-utils.js";

export const MAX_REST_RANGE_DAYS = 730;
export const MAX_REST_REASON_LENGTH = 120;

/**
 * Expands an array of RestDay records into a Set of YYYY-MM-DD keys
 * and a Map of dateKey -> RestDay info.
 */
export function expandRestDaysToDateMap(restDays = []) {
  const restInfoByDate = new Map();
  if (!Array.isArray(restDays)) return restInfoByDate;

  for (const period of restDays) {
    if (!isValidDateKey(period?.startDate) || !isValidDateKey(period?.endDate)) {
      continue;
    }
    if (period.endDate < period.startDate) continue;

    const span = Math.min(
      diffDays(period.endDate, period.startDate) + 1,
      MAX_REST_RANGE_DAYS
    );
    for (let i = 0; i < span; i += 1) {
      const dateKey = addDays(period.startDate, i);
      if (!restInfoByDate.has(dateKey)) {
        restInfoByDate.set(dateKey, period);
      }
    }
  }

  return restInfoByDate;
}

export function findOverlappingRestDay(
  restDays = [],
  startDate,
  endDate,
  excludeId = null
) {
  return restDays.find(
    (item) =>
      item.id !== excludeId &&
      item.startDate <= endDate &&
      item.endDate >= startDate
  );
}

export function validateRestDayInput(
  input,
  todayKey,
  { existingRestDay = null, allRestDays = [] } = {}
) {
  const errors = {};
  const startDate =
    typeof input?.startDate === "string" ? input.startDate.trim() : "";
  const endDate =
    typeof input?.endDate === "string" && input.endDate.trim()
      ? input.endDate.trim()
      : startDate;
  const reason =
    typeof input?.reason === "string" ? input.reason.trim() : "";

  if (!isValidDateKey(startDate)) {
    errors.startDate = "Please select a valid start date.";
  }
  if (!isValidDateKey(endDate)) {
    errors.endDate = "Please select a valid end date.";
  }

  if (!errors.startDate && !errors.endDate) {
    if (endDate < startDate) {
      errors.endDate = "End date must be on or after the start date.";
    } else if (diffDays(endDate, startDate) + 1 > MAX_REST_RANGE_DAYS) {
      errors.endDate = `A single rest period cannot exceed ${MAX_REST_RANGE_DAYS} days.`;
    }
  }

  if (reason.length > MAX_REST_REASON_LENGTH) {
    errors.reason = `Reason must be ${MAX_REST_REASON_LENGTH} characters or fewer.`;
  }

  if (!errors.startDate && !errors.endDate && todayKey) {
    if (!existingRestDay) {
      if (startDate < todayKey) {
        errors.startDate =
          "Rest days must be scheduled for today or a future date and cannot be added retroactively.";
      }
    } else {
      if (existingRestDay.endDate < todayKey) {
        errors.startDate = "Completed past rest periods cannot be modified.";
      } else if (existingRestDay.startDate >= todayKey) {
        if (startDate < todayKey) {
          errors.startDate =
            "Upcoming rest periods cannot be moved into the past.";
        }
      } else {
        // Active rest period (started in the past/earlier, ends today or future)
        if (startDate !== existingRestDay.startDate) {
          errors.startDate =
            "The start date of an active rest period cannot be changed retroactively.";
        }
        if (endDate < todayKey) {
          errors.endDate =
            "End date of an active rest period cannot be moved before today.";
        }
      }
    }
  }

  if (!errors.startDate && !errors.endDate) {
    const overlap = findOverlappingRestDay(
      allRestDays,
      startDate,
      endDate,
      existingRestDay?.id || null
    );
    if (overlap) {
      errors.overlap = `Overlaps with an existing rest period (${overlap.startDate} to ${overlap.endDate}).`;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      startDate,
      endDate,
      reason: reason || null,
    },
  };
}
