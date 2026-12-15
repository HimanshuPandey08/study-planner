import { DEFAULT_DAILY_TARGET, DEFAULT_TIMEZONE, TASK_STATUS } from "./constants.js";
import { addDays, diffDays, toDateKeyInTimezone } from "./date-utils.js";
import { expandRestDaysToDateMap } from "./rest-day-utils.js";

/**
 * Aggregates completed task counts by their actual local completion calendar date.
 * Reopened tasks (status !== COMPLETED or completedAt === null) are excluded.
 */
export function getCompletedCountsByDate(tasks, timezone = DEFAULT_TIMEZONE) {
  const counts = new Map();

  for (const task of tasks) {
    if (task.status !== TASK_STATUS.COMPLETED || !task.completedAt) continue;
    const dateKey = toDateKeyInTimezone(task.completedAt, timezone);
    if (!dateKey) continue;
    counts.set(dateKey, (counts.get(dateKey) || 0) + 1);
  }

  return counts;
}

/**
 * Returns true if all calendar dates strictly between `earlierKey` and `laterKey`
 * are scheduled rest days, allowing a streak to stay unbroken across a rest period.
 */
function isBridgedByRestDays(earlierKey, laterKey, restInfoByDate) {
  const gap = diffDays(laterKey, earlierKey);
  if (gap === 1) return true;
  if (gap <= 1) return false;
  for (let offset = 1; offset < gap; offset += 1) {
    if (!restInfoByDate.has(addDays(earlierKey, offset))) {
      return false;
    }
  }
  return true;
}

/**
 * Authoritative streak calculator honoring:
 * - User local timezone
 * - Historical DailyActivity target snapshots
 * - Rest-day preservation (excluded from productiveDays, preserves streaks without inflating them)
 */
export function calculateStreakMetrics(
  tasks = [],
  todayKey,
  dailyTarget = DEFAULT_DAILY_TARGET,
  timezone = DEFAULT_TIMEZONE,
  activities = null,
  restDays = []
) {
  const target = Math.max(1, Number(dailyTarget) || DEFAULT_DAILY_TARGET);
  const liveCounts = getCompletedCountsByDate(tasks, timezone);
  const restInfoByDate = expandRestDaysToDateMap(restDays);

  const completedCountsByDate = new Map(liveCounts);
  const targetByDate = new Map();
  const productiveDates = new Set();

  if (Array.isArray(activities) && activities.length > 0) {
    for (const row of activities) {
      if (!row?.activityDate) continue;
      const count =
        completedCountsByDate.get(row.activityDate) ??
        Math.max(0, Number(row.completedTaskCount) || 0);
      completedCountsByDate.set(row.activityDate, count);

      const rowTarget =
        row.activityDate === todayKey
          ? target
          : Math.max(1, Number(row.targetTasks) || target);
      targetByDate.set(row.activityDate, rowTarget);

      if (
        !restInfoByDate.has(row.activityDate) &&
        (row.activityDate === todayKey ? count >= target : Boolean(row.achieved))
      ) {
        productiveDates.add(row.activityDate);
      }
    }
  } else {
    for (const [dateKey, count] of completedCountsByDate.entries()) {
      targetByDate.set(dateKey, target);
      if (!restInfoByDate.has(dateKey) && count >= target) {
        productiveDates.add(dateKey);
      }
    }
  }

  // Always evaluate today live against current dailyTarget (unless today is a rest day)
  const completedToday = completedCountsByDate.get(todayKey) || 0;
  const isTodayRestDay = restInfoByDate.has(todayKey);
  const todayRestInfo = restInfoByDate.get(todayKey) || null;

  targetByDate.set(todayKey, target);
  if (!isTodayRestDay && completedToday >= target) {
    productiveDates.add(todayKey);
  } else {
    productiveDates.delete(todayKey);
  }

  const totalProductiveDays = productiveDates.size;
  const sortedDates = Array.from(productiveDates).sort();
  const earliestProductive = sortedDates[0] || null;

  // Current streak: start at today if productive, else yesterday (today not missed until ended, or if today is rest day)
  let currentStreak = 0;
  const isTodayProductive = productiveDates.has(todayKey);
  if (earliestProductive) {
    let cursor = isTodayProductive ? todayKey : addDays(todayKey, -1);
    while (cursor >= earliestProductive) {
      if (productiveDates.has(cursor)) {
        currentStreak += 1;
        cursor = addDays(cursor, -1);
      } else if (restInfoByDate.has(cursor)) {
        cursor = addDays(cursor, -1);
      } else {
        break;
      }
    }
  }

  // Longest streak across all historical productive dates (bridged by scheduled rest days)
  let longestStreak = 0;
  let running = 0;
  let prevDate = null;

  for (const dateKey of sortedDates) {
    if (prevDate && isBridgedByRestDays(prevDate, dateKey, restInfoByDate)) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) {
      longestStreak = running;
    }
    prevDate = dateKey;
  }

  const remainingForGoal = isTodayRestDay
    ? 0
    : Math.max(0, target - completedToday);
  const goalMet = !isTodayRestDay && completedToday >= target;
  const goalProgressPercent = Math.min(
    100,
    Math.round((completedToday / target) * 100)
  );

  return {
    dailyTarget: target,
    currentStreak,
    longestStreak,
    totalProductiveDays,
    completedToday,
    remainingForGoal,
    goalMet,
    goalProgressPercent,
    isTodayProductive,
    isTodayRestDay,
    todayRestInfo,
    completedCountsByDate,
    productiveDates,
    targetByDate,
  };
}
