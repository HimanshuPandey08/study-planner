import { DEFAULT_DAILY_TARGET, DEFAULT_TIMEZONE, TASK_STATUS } from "./constants.js";
import { addDays, toDateKeyInTimezone } from "./date-utils.js";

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
 * Calculates current streak, longest streak, total productive days, and today's goal progress.
 * Uses persisted DailyActivity snapshots when provided so historical target changes do not
 * rewrite past achievements, while falling back cleanly to live task counts if needed.
 */
export function calculateStreakMetrics(
  tasks = [],
  todayKey,
  dailyTarget = DEFAULT_DAILY_TARGET,
  timezone = DEFAULT_TIMEZONE,
  activities = null
) {
  const target = Math.max(1, Number(dailyTarget) || DEFAULT_DAILY_TARGET);
  const liveCounts = getCompletedCountsByDate(tasks, timezone);

  const completedCountsByDate = new Map(liveCounts);
  const targetByDate = new Map();
  const productiveDates = new Set();

  if (Array.isArray(activities) && activities.length > 0) {
    for (const row of activities) {
      if (!row?.activityDate) continue;
      // Preserve live completed count for today if already computed, or stored count
      const count =
        completedCountsByDate.get(row.activityDate) ??
        Math.max(0, Number(row.completedTaskCount) || 0);
      completedCountsByDate.set(row.activityDate, count);

      const rowTarget =
        row.activityDate === todayKey
          ? target
          : Math.max(1, Number(row.targetTasks) || target);
      targetByDate.set(row.activityDate, rowTarget);

      if (row.activityDate === todayKey ? count >= target : Boolean(row.achieved)) {
        productiveDates.add(row.activityDate);
      }
    }
  } else {
    for (const [dateKey, count] of completedCountsByDate.entries()) {
      targetByDate.set(dateKey, target);
      if (count >= target) {
        productiveDates.add(dateKey);
      }
    }
  }

  // Ensure today's live completions evaluate against today's configured target
  const completedToday = completedCountsByDate.get(todayKey) || 0;
  targetByDate.set(todayKey, target);
  if (completedToday >= target) {
    productiveDates.add(todayKey);
  } else {
    productiveDates.delete(todayKey);
  }

  const totalProductiveDays = productiveDates.size;

  // Current streak: starts from today if productive, otherwise from yesterday (today not missed before it ends)
  let currentStreak = 0;
  const isTodayProductive = productiveDates.has(todayKey);
  let cursor = isTodayProductive ? todayKey : addDays(todayKey, -1);

  while (productiveDates.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  // Longest streak across all historical productive dates
  const sortedDates = Array.from(productiveDates).sort();
  let longestStreak = 0;
  let running = 0;
  let prevDate = null;

  for (const dateKey of sortedDates) {
    if (prevDate && addDays(prevDate, 1) === dateKey) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) {
      longestStreak = running;
    }
    prevDate = dateKey;
  }

  const remainingForGoal = Math.max(0, target - completedToday);
  const goalMet = completedToday >= target;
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
    completedCountsByDate,
    productiveDates,
    targetByDate,
  };
}
