import { DEFAULT_TIMEZONE } from "./constants.js";

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const MONTH_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAY_SHORT_SUN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAY_LONG_SUN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function pad2(n) {
  return String(n).padStart(2, "0");
}

export function isValidDateKey(dateKey) {
  if (typeof dateKey !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    return false;
  }
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function parseDateKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return { year, monthIndex: month - 1, day };
}

export function formatDateKey(year, monthIndex, day) {
  const dt = new Date(Date.UTC(year, monthIndex, day));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(
    dt.getUTCDate()
  )}`;
}

export function parseDateKeyToUtcDate(dateKey) {
  const { year, monthIndex, day } = parseDateKey(dateKey);
  return new Date(Date.UTC(year, monthIndex, day));
}

export function utcDateToDateKey(dateValue) {
  if (!dateValue) return null;
  if (typeof dateValue === "string" && isValidDateKey(dateValue)) {
    return dateValue;
  }
  const dt = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 10);
}

/**
 * Returns wide UTC bounds around a local YYYY-MM-DD date key to cover all IANA timezones (-12..+14).
 */
export function getUtcBoundsForLocalDate(dateKey) {
  const { year, monthIndex, day } = parseDateKey(dateKey);
  const startMs = Date.UTC(year, monthIndex, day);
  return {
    windowStart: new Date(startMs - 15 * 3600 * 1000),
    windowEnd: new Date(startMs + 39 * 3600 * 1000),
  };
}

/**
 * Formats a Date or ISO timestamp into a YYYY-MM-DD calendar key in the target timezone.
 * Uses Intl.DateTimeFormat so UTC conversion never shifts the user's local calendar date.
 */
export function toDateKeyInTimezone(dateInput, timezone = DEFAULT_TIMEZONE) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return null;

  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);

    const lookup = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return `${lookup.year}-${lookup.month}-${lookup.day}`;
  } catch {
    return formatDateKey(date.getFullYear(), date.getMonth(), date.getDate());
  }
}

export function getTodayDateKey(timezone = DEFAULT_TIMEZONE) {
  return toDateKeyInTimezone(new Date(), timezone);
}

export function getCurrentHour(timezone = DEFAULT_TIMEZONE) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "numeric",
      hour12: false,
    }).formatToParts(new Date());
    const hourPart = parts.find((p) => p.type === "hour")?.value;
    const hour = Number(hourPart);
    return Number.isNaN(hour) ? 12 : hour % 24;
  } catch {
    return new Date().getHours();
  }
}

export function getGreetingForHour(hour) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function addDays(dateKey, deltaDays) {
  const { year, monthIndex, day } = parseDateKey(dateKey);
  const dt = new Date(Date.UTC(year, monthIndex, day + deltaDays));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(
    dt.getUTCDate()
  )}`;
}

export function addMonths(year, monthIndex, deltaMonths) {
  const dt = new Date(Date.UTC(year, monthIndex + deltaMonths, 1));
  return { year: dt.getUTCFullYear(), monthIndex: dt.getUTCMonth() };
}

export function diffDays(dateKeyA, dateKeyB) {
  const a = parseDateKey(dateKeyA);
  const b = parseDateKey(dateKeyB);
  const msA = Date.UTC(a.year, a.monthIndex, a.day);
  const msB = Date.UTC(b.year, b.monthIndex, b.day);
  return Math.round((msA - msB) / 86400000);
}

export function getDayOfWeek(dateKey) {
  const { year, monthIndex, day } = parseDateKey(dateKey);
  return new Date(Date.UTC(year, monthIndex, day)).getUTCDay(); // 0=Sun..6=Sat
}

export function getWeekdayHeaders(startOfWeek = "MONDAY") {
  if (startOfWeek === "SUNDAY") {
    return WEEKDAY_SHORT_SUN;
  }
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
}

export function getWeekStartDateKey(dateKey, startOfWeek = "MONDAY") {
  const dow = getDayOfWeek(dateKey);
  const startIndex = startOfWeek === "SUNDAY" ? 0 : 1;
  const offset = (dow - startIndex + 7) % 7;
  return addDays(dateKey, -offset);
}

export function getWeekDates(anchorDateKey, startOfWeek = "MONDAY") {
  const startKey = getWeekStartDateKey(anchorDateKey, startOfWeek);
  return Array.from({ length: 7 }, (_, i) => addDays(startKey, i));
}

export function getMonthGridDates(year, monthIndex, startOfWeek = "MONDAY") {
  const firstOfMonth = formatDateKey(year, monthIndex, 1);
  const firstDow = getDayOfWeek(firstOfMonth);
  const startIndex = startOfWeek === "SUNDAY" ? 0 : 1;
  const leadingDays = (firstDow - startIndex + 7) % 7;

  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const totalCells = Math.ceil((leadingDays + daysInMonth) / 7) * 7;

  const gridStartKey = addDays(firstOfMonth, -leadingDays);
  const cells = [];

  for (let i = 0; i < totalCells; i += 1) {
    const cellKey = addDays(gridStartKey, i);
    const parsed = parseDateKey(cellKey);
    cells.push({
      dateKey: cellKey,
      dayNumber: parsed.day,
      inCurrentMonth:
        parsed.year === year && parsed.monthIndex === monthIndex,
    });
  }

  return cells;
}

export function formatDisplayDate(
  dateKey,
  dateFormat = "MMM D, YYYY",
  options = {}
) {
  if (!isValidDateKey(dateKey)) return "";
  const { year, monthIndex, day } = parseDateKey(dateKey);
  const monthNum = pad2(monthIndex + 1);
  const dayNum = pad2(day);

  let base;
  switch (dateFormat) {
    case "DD/MM/YYYY":
      base = `${dayNum}/${monthNum}/${year}`;
      break;
    case "MM/DD/YYYY":
      base = `${monthNum}/${dayNum}/${year}`;
      break;
    case "YYYY-MM-DD":
      base = `${year}-${monthNum}-${dayNum}`;
      break;
    case "MMM D, YYYY":
    default:
      base = `${MONTH_SHORT[monthIndex]} ${day}, ${year}`;
      break;
  }

  if (options.includeWeekday) {
    const weekday = WEEKDAY_LONG_SUN[getDayOfWeek(dateKey)];
    return `${weekday}, ${base}`;
  }

  return base;
}

export function formatShortDate(dateKey) {
  if (!isValidDateKey(dateKey)) return "";
  const { monthIndex, day } = parseDateKey(dateKey);
  return `${MONTH_SHORT[monthIndex]} ${day}`;
}

export function formatMonthYear(year, monthIndex) {
  return `${MONTH_LONG[monthIndex]} ${year}`;
}

export function formatShortWeekday(dateKey) {
  return WEEKDAY_SHORT_SUN[getDayOfWeek(dateKey)];
}

export function formatLongWeekday(dateKey) {
  return WEEKDAY_LONG_SUN[getDayOfWeek(dateKey)];
}

export function formatDuration(minutes) {
  const mins = Number(minutes) || 0;
  if (mins <= 0) return "0m";
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hours === 0) return `${rem}m`;
  if (rem === 0) return `${hours}h`;
  return `${hours}h ${rem}m`;
}

/**
 * Converts a local YYYY-MM-DD date key into a realistic UTC ISO timestamp
 * representing afternoon completion in the target timezone.
 */
export function buildLocalCompletionTimestamp(
  dateKey,
  hour = 16,
  minute = 30
) {
  const { year, monthIndex, day } = parseDateKey(dateKey);
  // 16:30 IST = 11:00 UTC (same calendar day in IST & UTC)
  const utcHour = Math.max(0, Math.min(23, hour - 5));
  return new Date(
    Date.UTC(year, monthIndex, day, utcHour, minute, 0)
  ).toISOString();
}
