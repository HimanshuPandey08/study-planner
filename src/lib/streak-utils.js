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
 * Rules:
 * - Productive day: calendar day where completed tasks >= dailyTarget (based on completion date).
 * - Current day is not treated as missed before it ends: if today is not yet productive,
 *   streak continues from yesterday if yesterday was productive.
 * - Longest streak is preserved across full history.
 */
export function calculateStreakMetrics(
  tasks,
  todayKey,
  dailyTarget = DEFAULT_DAILY_TARGET,
  timezone = DEFAULT_TIMEZONE
) {
  const target = Math.max(1, Number(dailyTarget) || DEFAULT_DAILY_TARGET);
  const completedCountsByDate = getCompletedCountsByDate(tasks, timezone);

  const productiveDates = new Set();
  for (const [dateKey, count] of completedCountsByDate.entries()) {
    if (count >= target) {
      productiveDates.add(dateKey);
    }
  }

  const totalProductiveDays = productiveDates.size;

  // Current streak: start from today if productive, otherwise from yesterday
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

  const completedToday = completedCountsByDate.get(todayKey) || 0;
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
  };
}
