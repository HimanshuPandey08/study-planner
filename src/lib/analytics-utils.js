import {
  ANALYTICS_RANGES,
  DEFAULT_DAILY_TARGET,
  DEFAULT_TIMEZONE,
  TASK_STATUS,
} from "./constants.js";
import {
  addDays,
  formatShortDate,
  formatShortWeekday,
  getWeekStartDateKey,
  parseDateKey,
  toDateKeyInTimezone,
} from "./date-utils.js";
import { getCompletedCountsByDate } from "./streak-utils.js";
import { isTaskOverdue } from "./task-utils.js";

const MONTH_ABBR = [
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

export function getRangeCutoffDateKey(todayKey, rangeValue) {
  const found = ANALYTICS_RANGES.find((r) => r.value === rangeValue);
  if (!found || !found.days) return null;
  return addDays(todayKey, -(found.days - 1));
}

export function getTaskStudyMinutes(task) {
  const mins = task.actualMinutes ?? task.estimatedMinutes ?? 0;
  return Math.max(0, Number(mins) || 0);
}

/**
 * Computes summary analytics cards and chart datasets for the chosen time filter.
 */
export function computeAnalyticsData({
  tasks,
  subjects,
  todayKey,
  range = "30d",
  dailyTarget = DEFAULT_DAILY_TARGET,
  timezone = DEFAULT_TIMEZONE,
  activities = null,
}) {
  const target = Math.max(1, Number(dailyTarget) || DEFAULT_DAILY_TARGET);
  const cutoffKey = getRangeCutoffDateKey(todayKey, range);

  const totalTasksCreated = tasks.length;
  const totalPendingTasks = tasks.filter(
    (t) => t.status === TASK_STATUS.PENDING
  ).length;
  const totalOverdueTasks = tasks.filter((t) =>
    isTaskOverdue(t, todayKey)
  ).length;

  const activityByDate = new Map(
    Array.isArray(activities)
      ? activities.map((a) => [a.activityDate, a])
      : []
  );

  // Tasks relevant to completion rate: scheduled up to today (and within cutoff if set)
  const scopedScheduledTasks = tasks.filter((t) => {
    if (t.scheduledDate > todayKey) return false;
    if (cutoffKey && t.scheduledDate < cutoffKey) return false;
    return true;
  });

  // Completed tasks based on actual completion date within period
  const completedInRange = tasks.filter((t) => {
    if (t.status !== TASK_STATUS.COMPLETED || !t.completedAt) return false;
    const completedDateKey = toDateKeyInTimezone(t.completedAt, timezone);
    if (!completedDateKey || completedDateKey > todayKey) return false;
    if (cutoffKey && completedDateKey < cutoffKey) return false;
    return true;
  });

  const totalCompletedTasks = completedInRange.length;
  const totalStudyMinutes = completedInRange.reduce(
    (sum, t) => sum + getTaskStudyMinutes(t),
    0
  );
  const totalStudyHours = Number((totalStudyMinutes / 60).toFixed(1));

  // Productive days inside the filtered range
  const completedCountsInRange = new Map();
  const minutesByDate = new Map();

  for (const task of completedInRange) {
    const key = toDateKeyInTimezone(task.completedAt, timezone);
    completedCountsInRange.set(key, (completedCountsInRange.get(key) || 0) + 1);
    minutesByDate.set(
      key,
      (minutesByDate.get(key) || 0) + getTaskStudyMinutes(task)
    );
  }

  let productiveDays = 0;
  let tasksOnProductiveDays = 0;
  for (const [dateKey, count] of completedCountsInRange.entries()) {
    const storedActivity = activityByDate.get(dateKey);
    const dayAchieved =
      dateKey === todayKey
        ? count >= target
        : storedActivity
        ? Boolean(storedActivity.achieved)
        : count >= target;

    if (dayAchieved) {
      productiveDays += 1;
      tasksOnProductiveDays += count;
    }
  }

  const avgTasksPerProductiveDay =
    productiveDays > 0
      ? Number((tasksOnProductiveDays / productiveDays).toFixed(1))
      : 0;

  const scopedCompletedCount = scopedScheduledTasks.filter(
    (t) => t.status === TASK_STATUS.COMPLETED
  ).length;
  const completionRate =
    scopedScheduledTasks.length > 0
      ? Math.round((scopedCompletedCount / scopedScheduledTasks.length) * 100)
      : 0;

  // Weekly series within selected range
  const weeklySeries = Array.from({ length: 7 }, (_, i) => {
    const dateKey = addDays(todayKey, -(6 - i));
    return {
      dateKey,
      label: formatShortWeekday(dateKey),
      fullLabel: formatShortDate(dateKey),
      completed: completedCountsInRange.get(dateKey) || 0,
      minutes: minutesByDate.get(dateKey) || 0,
    };
  });

  // Always-accurate last 7 days series for Dashboard & Weekly bar chart
  const allCompletedCounts = getCompletedCountsByDate(tasks, timezone);
  const allMinutesByDate = new Map();
  for (const task of tasks) {
    if (task.status !== TASK_STATUS.COMPLETED || !task.completedAt) continue;
    const key = toDateKeyInTimezone(task.completedAt, timezone);
    if (!key) continue;
    allMinutesByDate.set(
      key,
      (allMinutesByDate.get(key) || 0) + getTaskStudyMinutes(task)
    );
  }

  const last7DaysSeries = Array.from({ length: 7 }, (_, i) => {
    const dateKey = addDays(todayKey, -(6 - i));
    return {
      dateKey,
      label: formatShortWeekday(dateKey),
      fullLabel: formatShortDate(dateKey),
      completed: allCompletedCounts.get(dateKey) || 0,
      minutes: allMinutesByDate.get(dateKey) || 0,
    };
  });

  // Monthly completed tasks chart
  const monthBucketsMap = new Map();
  const todayParsed = parseDateKey(todayKey);
  const monthCount = range === "7d" || range === "30d" ? 6 : 12;

  for (let i = monthCount - 1; i >= 0; i -= 1) {
    const dt = new Date(
      Date.UTC(todayParsed.year, todayParsed.monthIndex - i, 1)
    );
    const ymKey = `${dt.getUTCFullYear()}-${String(
      dt.getUTCMonth() + 1
    ).padStart(2, "0")}`;
    monthBucketsMap.set(ymKey, {
      monthKey: ymKey,
      label: MONTH_ABBR[dt.getUTCMonth()],
      completed: 0,
      minutes: 0,
    });
  }

  for (const task of completedInRange) {
    const key = toDateKeyInTimezone(task.completedAt, timezone);
    if (!key) continue;
    const ymKey = key.slice(0, 7);
    const bucket = monthBucketsMap.get(ymKey);
    if (bucket) {
      bucket.completed += 1;
      bucket.minutes += getTaskStudyMinutes(task);
    }
  }
  const monthlySeries = Array.from(monthBucketsMap.values());

  // Subject-wise study distribution (handles unassigned tasks gracefully)
  const subjectStatsMap = new Map(
    subjects.map((s) => [
      s.id,
      {
        subjectId: s.id,
        name: s.name,
        color: s.color,
        completedCount: 0,
        minutes: 0,
      },
    ])
  );

  let unassignedEntry = null;
  for (const task of completedInRange) {
    const entry = task.subjectId ? subjectStatsMap.get(task.subjectId) : null;
    if (entry) {
      entry.completedCount += 1;
      entry.minutes += getTaskStudyMinutes(task);
    } else {
      if (!unassignedEntry) {
        unassignedEntry = {
          subjectId: "__unassigned__",
          name: "Unassigned",
          color: "#94A3B8",
          completedCount: 0,
          minutes: 0,
        };
      }
      unassignedEntry.completedCount += 1;
      unassignedEntry.minutes += getTaskStudyMinutes(task);
    }
  }

  const allSubjectRows = Array.from(subjectStatsMap.values());
  if (unassignedEntry) {
    allSubjectRows.push(unassignedEntry);
  }

  const subjectDistribution = allSubjectRows
    .map((item) => ({
      ...item,
      hours: Number((item.minutes / 60).toFixed(1)),
      sharePercent:
        totalStudyMinutes > 0
          ? Math.round((item.minutes / totalStudyMinutes) * 100)
          : 0,
    }))
    .sort((a, b) => b.minutes - a.minutes || b.completedCount - a.completedCount);

  // Study duration trend
  let durationTrend = [];
  if (range === "7d") {
    durationTrend = weeklySeries.map((d) => ({
      label: d.label,
      fullLabel: d.fullLabel,
      minutes: d.minutes,
      hours: Number((d.minutes / 60).toFixed(2)),
    }));
  } else if (range === "30d") {
    durationTrend = Array.from({ length: 10 }, (_, idx) => {
      const start = addDays(todayKey, -29 + idx * 3);
      let mins = 0;
      for (let d = 0; d < 3; d += 1) {
        const k = addDays(start, d);
        if (k <= todayKey) {
          mins += minutesByDate.get(k) || 0;
        }
      }
      return {
        label: formatShortDate(start),
        fullLabel: `${formatShortDate(start)} – ${formatShortDate(
          addDays(start, 2) <= todayKey ? addDays(start, 2) : todayKey
        )}`,
        minutes: mins,
        hours: Number((mins / 60).toFixed(2)),
      };
    });
  } else if (range === "90d") {
    durationTrend = Array.from({ length: 13 }, (_, idx) => {
      const start = addDays(todayKey, -90 + idx * 7);
      let mins = 0;
      for (let d = 0; d < 7; d += 1) {
        const k = addDays(start, d);
        if (k <= todayKey) {
          mins += minutesByDate.get(k) || 0;
        }
      }
      return {
        label: formatShortDate(start),
        fullLabel: `Week of ${formatShortDate(start)}`,
        minutes: mins,
        hours: Number((mins / 60).toFixed(2)),
      };
    });
  } else {
    durationTrend = monthlySeries.map((m) => ({
      label: m.label,
      fullLabel: m.monthKey,
      minutes: m.minutes,
      hours: Number((m.minutes / 60).toFixed(1)),
    }));
  }

  return {
    totalTasksCreated,
    totalPendingTasks,
    totalOverdueTasks,
    totalCompletedTasks,
    totalStudyMinutes,
    totalStudyHours,
    avgTasksPerProductiveDay,
    productiveDays,
    completionRate,
    last7DaysSeries,
    weeklySeries,
    monthlySeries,
    subjectDistribution,
    durationTrend,
  };
}

/**
 * Generates a ~12-month GitHub-style activity heatmap aligned to week columns.
 * Uses persisted DailyActivity snapshots when available for historical target accuracy.
 */
export function buildActivityHeatmap({
  tasks,
  todayKey,
  dailyTarget = DEFAULT_DAILY_TARGET,
  timezone = DEFAULT_TIMEZONE,
  startOfWeek = "MONDAY",
  activities = null,
}) {
  const target = Math.max(1, Number(dailyTarget) || DEFAULT_DAILY_TARGET);
  const countsByDate = getCompletedCountsByDate(tasks, timezone);
  const activityByDate = new Map(
    Array.isArray(activities)
      ? activities.map((a) => [a.activityDate, a])
      : []
  );

  const currentWeekStart = getWeekStartDateKey(todayKey, startOfWeek);
  const firstCellDate = addDays(currentWeekStart, -51 * 7);

  const weeks = [];
  const monthLabels = [];
  let lastLabeledMonth = null;

  for (let w = 0; w < 52; w += 1) {
    const weekStart = addDays(firstCellDate, w * 7);
    const parsedStart = parseDateKey(weekStart);
    const monthTag = `${parsedStart.year}-${parsedStart.monthIndex}`;
    if (monthTag !== lastLabeledMonth) {
      monthLabels.push({
        weekIndex: w,
        label: MONTH_ABBR[parsedStart.monthIndex],
      });
      lastLabeledMonth = monthTag;
    }

    const days = [];
    for (let d = 0; d < 7; d += 1) {
      const dateKey = addDays(weekStart, d);
      const isFuture = dateKey > todayKey;
      const stored = activityByDate.get(dateKey);
      const count = isFuture
        ? 0
        : countsByDate.get(dateKey) ?? stored?.completedTaskCount ?? 0;

      const dayTarget =
        dateKey === todayKey
          ? target
          : Math.max(1, Number(stored?.targetTasks) || target);
      const isProductive =
        !isFuture &&
        (dateKey === todayKey
          ? count >= target
          : stored
          ? Boolean(stored.achieved)
          : count >= target);

      let level = 0;
      if (!isFuture && count > 0) {
        if (isProductive && count >= dayTarget + 1) level = 4;
        else if (isProductive) level = 3;
        else if (count >= Math.max(2, Math.ceil(dayTarget * 0.6))) level = 2;
        else level = 1;
      }

      days.push({
        dateKey,
        count,
        level,
        isFuture,
        isToday: dateKey === todayKey,
        isProductive,
      });
    }
    weeks.push(days);
  }

  return { weeks, monthLabels, target };
}
