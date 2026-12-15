import {
  ANALYTICS_RANGES,
  DEFAULT_DAILY_TARGET,
  DEFAULT_TIMEZONE,
  TASK_STATUS,
} from "./constants.js";
import {
  addDays,
  addMonths,
  formatDateKey,
  formatMonthYear,
  formatShortDate,
  formatShortWeekday,
  getWeekDates,
  getWeekStartDateKey,
  parseDateKey,
  toDateKeyInTimezone,
} from "./date-utils.js";
import { expandRestDaysToDateMap } from "./rest-day-utils.js";
import { calculateStreakMetrics, getCompletedCountsByDate } from "./streak-utils.js";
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

function getTargetForDate(dateKey, todayKey, defaultTarget, targetByDate) {
  if (dateKey === todayKey) return defaultTarget;
  return targetByDate.get(dateKey) ?? defaultTarget;
}

function summarizeCalendarWindow({
  startKey,
  endKey,
  todayKey,
  firstTrackingDate,
  tasks,
  timezone,
  defaultTarget,
  streakMetrics,
  restInfoByDate,
}) {
  const scheduledInWindow = tasks.filter(
    (t) => t.scheduledDate >= startKey && t.scheduledDate <= endKey
  );
  const completedInWindow = tasks.filter((t) => {
    if (t.status !== TASK_STATUS.COMPLETED || !t.completedAt) return false;
    const key = toDateKeyInTimezone(t.completedAt, timezone);
    return Boolean(key && key >= startKey && key <= endKey);
  });

  let productiveDays = 0;
  let missedDays = 0;
  let restDays = 0;
  let evaluatedDays = 0;

  let cursor = startKey;
  while (cursor <= endKey) {
    const isRest = restInfoByDate.has(cursor);
    if (isRest) {
      restDays += 1;
    }

    const canEvaluate =
      firstTrackingDate &&
      cursor >= firstTrackingDate &&
      cursor <= todayKey &&
      !isRest;

    if (canEvaluate) {
      const isProd = streakMetrics.productiveDates.has(cursor);
      if (cursor < todayKey || isProd) {
        evaluatedDays += 1;
        if (isProd) {
          productiveDays += 1;
        } else if (cursor < todayKey) {
          missedDays += 1;
        }
      }
    }

    cursor = addDays(cursor, 1);
  }

  const goalAchievementRate =
    evaluatedDays > 0 ? Math.round((productiveDays / evaluatedDays) * 100) : 0;

  return {
    totalCompletedTasks: completedInWindow.length,
    totalScheduledTasks: scheduledInWindow.length,
    productiveDays,
    missedDays,
    restDays,
    evaluatedDays,
    goalAchievementRate,
    hasData:
      scheduledInWindow.length > 0 ||
      completedInWindow.length > 0 ||
      productiveDays > 0 ||
      restDays > 0,
  };
}

/**
 * Computes comprehensive weekly, monthly, subject-wise, and trend analytics
 * for the authenticated user. Returns zero fake data for new accounts.
 */
export function computeAnalyticsData({
  tasks = [],
  subjects = [],
  todayKey,
  range = "30d",
  dailyTarget = DEFAULT_DAILY_TARGET,
  timezone = DEFAULT_TIMEZONE,
  startOfWeek = "MONDAY",
  activities = null,
  restDays = [],
}) {
  const target = Math.max(1, Number(dailyTarget) || DEFAULT_DAILY_TARGET);
  const cutoffKey = getRangeCutoffDateKey(todayKey, range);
  const restInfoByDate = expandRestDaysToDateMap(restDays);
  const streakMetrics = calculateStreakMetrics(
    tasks,
    todayKey,
    target,
    timezone,
    activities,
    restDays
  );

  // Determine earliest observed activity or scheduled date so pre-signup days aren't treated as missed
  let firstTrackingDate = null;
  const considerTrackingDate = (dateKey) => {
    if (!dateKey || dateKey > todayKey) return;
    if (!firstTrackingDate || dateKey < firstTrackingDate) {
      firstTrackingDate = dateKey;
    }
  };
  for (const t of tasks) {
    considerTrackingDate(t.scheduledDate);
    if (t.completedAt) {
      considerTrackingDate(toDateKeyInTimezone(t.completedAt, timezone));
    }
  }
  if (Array.isArray(activities)) {
    for (const a of activities) {
      considerTrackingDate(a.activityDate);
    }
  }

  const totalTasksCreated = tasks.length;
  const totalPendingTasks = tasks.filter(
    (t) => t.status === TASK_STATUS.PENDING
  ).length;
  const totalOverdueTasks = tasks.filter((t) =>
    isTaskOverdue(t, todayKey)
  ).length;

  const scopedScheduledTasks = tasks.filter((t) => {
    if (cutoffKey && t.scheduledDate < cutoffKey) return false;
    return true;
  });
  const totalScheduledTasks = scopedScheduledTasks.length;

  const scopedDueTasks = scopedScheduledTasks.filter(
    (t) => t.scheduledDate <= todayKey
  );
  const scopedCompletedCount = scopedDueTasks.filter(
    (t) => t.status === TASK_STATUS.COMPLETED
  ).length;
  const completionRate =
    scopedDueTasks.length > 0
      ? Math.round((scopedCompletedCount / scopedDueTasks.length) * 100)
      : 0;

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

  // Range window goal achievement & missed/rest counts
  const windowStartKey = cutoffKey
    ? firstTrackingDate && firstTrackingDate > cutoffKey
      ? firstTrackingDate
      : cutoffKey
    : firstTrackingDate || todayKey;

  const rangeWindowStats = firstTrackingDate
    ? summarizeCalendarWindow({
        startKey: windowStartKey,
        endKey: todayKey,
        todayKey,
        firstTrackingDate,
        tasks,
        timezone,
        defaultTarget: target,
        streakMetrics,
        restInfoByDate,
      })
    : {
        productiveDays: 0,
        missedDays: 0,
        restDays: 0,
        evaluatedDays: 0,
        goalAchievementRate: 0,
      };

  let tasksOnProductiveDays = 0;
  for (const [dateKey, count] of completedCountsInRange.entries()) {
    if (streakMetrics.productiveDates.has(dateKey)) {
      tasksOnProductiveDays += count;
    }
  }
  const avgTasksPerProductiveDay =
    rangeWindowStats.productiveDays > 0
      ? Number(
          (tasksOnProductiveDays / rangeWindowStats.productiveDays).toFixed(1)
        )
      : 0;

  // Current Week Analytics (Monday-Sunday or Sunday-Saturday per user preference)
  const currentWeekDates = getWeekDates(todayKey, startOfWeek);
  const weekScheduledCounts = new Map();
  for (const task of tasks) {
    weekScheduledCounts.set(
      task.scheduledDate,
      (weekScheduledCounts.get(task.scheduledDate) || 0) + 1
    );
  }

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

  let weeklyCompletedTotal = 0;
  let weeklyProductiveDays = 0;
  let weeklyEvaluatedDays = 0;
  let weeklyRestDays = 0;

  const currentWeekDays = currentWeekDates.map((dateKey) => {
    const completed = allCompletedCounts.get(dateKey) || 0;
    const scheduled = weekScheduledCounts.get(dateKey) || 0;
    const dayTarget = getTargetForDate(
      dateKey,
      todayKey,
      target,
      streakMetrics.targetByDate
    );
    const isRestDay = restInfoByDate.has(dateKey);
    const isFuture = dateKey > todayKey;
    const achieved =
      !isFuture && !isRestDay && streakMetrics.productiveDates.has(dateKey);

    if (!isFuture) {
      weeklyCompletedTotal += completed;
    }
    if (isRestDay) {
      weeklyRestDays += 1;
    } else if (
      firstTrackingDate &&
      dateKey >= firstTrackingDate &&
      !isFuture &&
      (dateKey < todayKey || achieved)
    ) {
      weeklyEvaluatedDays += 1;
      if (achieved) weeklyProductiveDays += 1;
    }

    return {
      dateKey,
      label: formatShortWeekday(dateKey),
      fullLabel: formatShortDate(dateKey),
      completed,
      scheduled,
      target: dayTarget,
      achieved,
      isRestDay,
      isToday: dateKey === todayKey,
      isFuture,
    };
  });

  const weeklyGoalAchievementRate =
    weeklyEvaluatedDays > 0
      ? Math.round((weeklyProductiveDays / weeklyEvaluatedDays) * 100)
      : 0;

  const currentWeekAnalytics = {
    days: currentWeekDays,
    completedTotal: weeklyCompletedTotal,
    productiveDays: weeklyProductiveDays,
    restDays: weeklyRestDays,
    evaluatedDays: weeklyEvaluatedDays,
    goalAchievementRate: weeklyGoalAchievementRate,
  };

  // Rolling 7 days series (for Dashboard & Weekly Trend)
  const last7DaysSeries = Array.from({ length: 7 }, (_, i) => {
    const dateKey = addDays(todayKey, -(6 - i));
    const dayTarget = getTargetForDate(
      dateKey,
      todayKey,
      target,
      streakMetrics.targetByDate
    );
    return {
      dateKey,
      label: formatShortWeekday(dateKey),
      fullLabel: formatShortDate(dateKey),
      completed: allCompletedCounts.get(dateKey) || 0,
      minutes: allMinutesByDate.get(dateKey) || 0,
      target: dayTarget,
      achieved: streakMetrics.productiveDates.has(dateKey),
      isRestDay: restInfoByDate.has(dateKey),
    };
  });

  const weeklySeries = last7DaysSeries;

  // Current & Previous Calendar Month Analytics
  const todayParsed = parseDateKey(todayKey);
  const currentMonthStart = formatDateKey(
    todayParsed.year,
    todayParsed.monthIndex,
    1
  );
  const currentMonthDaysCount = new Date(
    Date.UTC(todayParsed.year, todayParsed.monthIndex + 1, 0)
  ).getUTCDate();
  const currentMonthEnd = formatDateKey(
    todayParsed.year,
    todayParsed.monthIndex,
    currentMonthDaysCount
  );

  const currentMonthSummary = summarizeCalendarWindow({
    startKey: currentMonthStart,
    endKey: currentMonthEnd,
    todayKey,
    firstTrackingDate,
    tasks,
    timezone,
    defaultTarget: target,
    streakMetrics,
    restInfoByDate,
  });

  const prevMonthMeta = addMonths(todayParsed.year, todayParsed.monthIndex, -1);
  const prevMonthStart = formatDateKey(
    prevMonthMeta.year,
    prevMonthMeta.monthIndex,
    1
  );
  const prevMonthDaysCount = new Date(
    Date.UTC(prevMonthMeta.year, prevMonthMeta.monthIndex + 1, 0)
  ).getUTCDate();
  const prevMonthEnd = formatDateKey(
    prevMonthMeta.year,
    prevMonthMeta.monthIndex,
    prevMonthDaysCount
  );

  const previousMonthSummary = summarizeCalendarWindow({
    startKey: prevMonthStart,
    endKey: prevMonthEnd,
    todayKey,
    firstTrackingDate,
    tasks,
    timezone,
    defaultTarget: target,
    streakMetrics,
    restInfoByDate,
  });

  const monthlyAnalytics = {
    monthLabel: formatMonthYear(todayParsed.year, todayParsed.monthIndex),
    ...currentMonthSummary,
    previousMonth: {
      monthLabel: formatMonthYear(prevMonthMeta.year, prevMonthMeta.monthIndex),
      ...previousMonthSummary,
    },
    completedDelta: previousMonthSummary.hasData
      ? currentMonthSummary.totalCompletedTasks -
        previousMonthSummary.totalCompletedTasks
      : null,
    achievementRateDelta:
      previousMonthSummary.evaluatedDays > 0 &&
      currentMonthSummary.evaluatedDays > 0
        ? currentMonthSummary.goalAchievementRate -
          previousMonthSummary.goalAchievementRate
        : null,
  };

  // Monthly completed tasks chart (last 6 or 12 months)
  const monthBucketsMap = new Map();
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

  // Subject-wise study distribution (both completed & total scheduled tasks per subject + unassigned)
  const subjectStatsMap = new Map(
    subjects.map((s) => [
      s.id,
      {
        subjectId: s.id,
        name: s.name,
        color: s.color,
        totalCount: 0,
        completedCount: 0,
        minutes: 0,
      },
    ])
  );

  let unassignedEntry = {
    subjectId: "__unassigned__",
    name: "Unassigned",
    color: "#94A3B8",
    totalCount: 0,
    completedCount: 0,
    minutes: 0,
  };

  for (const task of scopedScheduledTasks) {
    const entry = task.subjectId ? subjectStatsMap.get(task.subjectId) : null;
    if (entry) {
      entry.totalCount += 1;
    } else {
      unassignedEntry.totalCount += 1;
    }
  }

  for (const task of completedInRange) {
    const entry = task.subjectId ? subjectStatsMap.get(task.subjectId) : null;
    if (entry) {
      entry.completedCount += 1;
      entry.minutes += getTaskStudyMinutes(task);
    } else {
      unassignedEntry.completedCount += 1;
      unassignedEntry.minutes += getTaskStudyMinutes(task);
    }
  }

  const allSubjectRows = Array.from(subjectStatsMap.values());
  if (unassignedEntry.totalCount > 0 || unassignedEntry.completedCount > 0) {
    allSubjectRows.push(unassignedEntry);
  }

  const subjectDistribution = allSubjectRows
    .map((item) => ({
      ...item,
      completionRate:
        item.totalCount > 0
          ? Math.round((item.completedCount / item.totalCount) * 100)
          : 0,
      hours: Number((item.minutes / 60).toFixed(1)),
      sharePercent:
        totalStudyMinutes > 0
          ? Math.round((item.minutes / totalStudyMinutes) * 100)
          : 0,
    }))
    .sort(
      (a, b) =>
        b.completedCount - a.completedCount ||
        b.totalCount - a.totalCount ||
        b.minutes - a.minutes
    );

  // Study duration & completion trend
  let durationTrend = [];
  if (range === "7d") {
    durationTrend = weeklySeries.map((d) => ({
      label: d.label,
      fullLabel: d.fullLabel,
      completed: d.completed,
      minutes: d.minutes,
      hours: Number((d.minutes / 60).toFixed(2)),
    }));
  } else if (range === "30d") {
    durationTrend = Array.from({ length: 10 }, (_, idx) => {
      const start = addDays(todayKey, -29 + idx * 3);
      let mins = 0;
      let comp = 0;
      for (let d = 0; d < 3; d += 1) {
        const k = addDays(start, d);
        if (k <= todayKey) {
          mins += minutesByDate.get(k) || 0;
          comp += completedCountsInRange.get(k) || 0;
        }
      }
      return {
        label: formatShortDate(start),
        fullLabel: `${formatShortDate(start)} – ${formatShortDate(
          addDays(start, 2) <= todayKey ? addDays(start, 2) : todayKey
        )}`,
        completed: comp,
        minutes: mins,
        hours: Number((mins / 60).toFixed(2)),
      };
    });
  } else if (range === "90d") {
    durationTrend = Array.from({ length: 13 }, (_, idx) => {
      const start = addDays(todayKey, -90 + idx * 7);
      let mins = 0;
      let comp = 0;
      for (let d = 0; d < 7; d += 1) {
        const k = addDays(start, d);
        if (k <= todayKey) {
          mins += minutesByDate.get(k) || 0;
          comp += completedCountsInRange.get(k) || 0;
        }
      }
      return {
        label: formatShortDate(start),
        fullLabel: `Week of ${formatShortDate(start)}`,
        completed: comp,
        minutes: mins,
        hours: Number((mins / 60).toFixed(2)),
      };
    });
  } else {
    durationTrend = monthlySeries.map((m) => ({
      label: m.label,
      fullLabel: m.monthKey,
      completed: m.completed,
      minutes: m.minutes,
      hours: Number((m.minutes / 60).toFixed(1)),
    }));
  }

  return {
    hasAnyData:
      tasks.length > 0 ||
      (Array.isArray(activities) && activities.length > 0) ||
      (Array.isArray(restDays) && restDays.length > 0),
    totalTasksCreated,
    totalScheduledTasks,
    totalPendingTasks,
    totalOverdueTasks,
    totalCompletedTasks,
    totalStudyMinutes,
    totalStudyHours,
    avgTasksPerProductiveDay,
    productiveDays: rangeWindowStats.productiveDays,
    missedDays: rangeWindowStats.missedDays,
    restDaysCount: rangeWindowStats.restDays,
    dailyGoalAchievementRate: rangeWindowStats.goalAchievementRate,
    completionRate,
    last7DaysSeries,
    weeklySeries,
    currentWeekAnalytics,
    monthlyAnalytics,
    monthlySeries,
    subjectDistribution,
    durationTrend,
  };
}

/**
 * Generates a ~12-month GitHub-style activity heatmap aligned to week columns.
 * Distinguishes no activity, partial completions, daily goal achieved, scheduled rest day, and future dates.
 */
export function buildActivityHeatmap({
  tasks = [],
  todayKey,
  dailyTarget = DEFAULT_DAILY_TARGET,
  timezone = DEFAULT_TIMEZONE,
  startOfWeek = "MONDAY",
  activities = null,
  restDays = [],
}) {
  const target = Math.max(1, Number(dailyTarget) || DEFAULT_DAILY_TARGET);
  const countsByDate = getCompletedCountsByDate(tasks, timezone);
  const restInfoByDate = expandRestDaysToDateMap(restDays);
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
      const restPeriod = restInfoByDate.get(dateKey) || null;
      const isRestDay = Boolean(restPeriod);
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
        !isRestDay &&
        (dateKey === todayKey
          ? count >= target
          : stored
          ? Boolean(stored.achieved)
          : count >= target);

      let level = 0;
      if (!isFuture && !isRestDay && count > 0) {
        if (isProductive && count >= dayTarget + 1) level = 4;
        else if (isProductive) level = 3;
        else if (count >= Math.max(2, Math.ceil(dayTarget * 0.6))) level = 2;
        else level = 1;
      }

      days.push({
        dateKey,
        count,
        target: dayTarget,
        level,
        isFuture,
        isToday: dateKey === todayKey,
        isProductive,
        isRestDay,
        restReason: restPeriod?.reason || null,
      });
    }
    weeks.push(days);
  }

  return { weeks, monthLabels, target };
}
