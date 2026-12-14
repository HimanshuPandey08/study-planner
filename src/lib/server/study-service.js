import "server-only";
import prisma from "@/lib/prisma";
import {
  DATE_FORMAT_OPTIONS,
  DEFAULT_DAILY_TARGET,
  DEFAULT_TIMEZONE,
  TASK_STATUS,
  TIMEZONE_OPTIONS,
} from "@/lib/constants";
import {
  getTodayDateKey,
  getUtcBoundsForLocalDate,
  isValidDateKey,
  parseDateKeyToUtcDate,
  toDateKeyInTimezone,
  utcDateToDateKey,
} from "@/lib/date-utils";
import { VALID_THEME_PREFERENCES } from "@/lib/theme-utils";

const VALID_DATE_FORMATS = new Set(DATE_FORMAT_OPTIONS.map((d) => d.value));
const VALID_TIMEZONES = new Set(TIMEZONE_OPTIONS.map((t) => t.value));

export class AppHttpError extends Error {
  constructor(message, statusCode = 400, details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function serializeSubject(subject) {
  return {
    id: subject.id,
    name: subject.name,
    description: subject.description || "",
    color: subject.color,
    icon: subject.icon || null,
    createdAt: subject.createdAt.toISOString(),
    updatedAt: subject.updatedAt.toISOString(),
    ...(subject._count ? { taskCount: subject._count.tasks } : {}),
  };
}

export function serializeTask(task) {
  return {
    id: task.id,
    title: task.title,
    description: task.description || "",
    notes: task.notes || "",
    scheduledDate: utcDateToDateKey(task.scheduledDate),
    estimatedMinutes: task.estimatedMinutes,
    actualMinutes: task.actualMinutes ?? null,
    priority: task.priority,
    status: task.status,
    completedAt: task.completedAt ? task.completedAt.toISOString() : null,
    subjectId: task.subjectId ?? null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

export function serializeSettings(settings) {
  return {
    id: settings.id,
    dailyTarget: settings.dailyTarget,
    theme: settings.theme,
    timezone: settings.timezone,
    weekStartsOn: settings.weekStartsOn,
    startOfWeek: settings.weekStartsOn,
    dateFormat: settings.dateFormat,
    createdAt: settings.createdAt.toISOString(),
    updatedAt: settings.updatedAt.toISOString(),
  };
}

export function serializeActivity(activity) {
  return {
    id: activity.id,
    activityDate: utcDateToDateKey(activity.activityDate),
    completedTaskCount: activity.completedTaskCount,
    targetTasks: activity.targetTasks,
    achieved: activity.achieved,
  };
}

export async function ensureUserSettings(db = prisma) {
  return db.userSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      dailyTarget: DEFAULT_DAILY_TARGET,
      theme: "SYSTEM",
      timezone: DEFAULT_TIMEZONE,
      weekStartsOn: "MONDAY",
      dateFormat: "MMM D, YYYY",
    },
  });
}

function isTransientNeonError(error) {
  if (!error || error.__nonRetryableInTx) return false;
  const ctorName = error?.constructor?.name || error?.name || "";
  const msg = String(error?.message || "");
  return (
    ctorName === "ErrorEvent" ||
    msg.includes("non-101 status code") ||
    msg.includes("fetch failed") ||
    error?.code === "ECONNRESET" ||
    error?.code === "ETIMEDOUT"
  );
}

export async function withTransientDbRetry(fn, delays = [350, 900]) {
  let lastError;
  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt === delays.length || !isTransientNeonError(error)) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }
  }
  throw lastError;
}

export async function runDbTransaction(fn) {
  return withTransientDbRetry(async () => {
    let startedBody = false;
    try {
      return await prisma.$transaction(
        async (tx) => {
          startedBody = true;
          return fn(tx);
        },
        { maxWait: 10000, timeout: 15000 }
      );
    } catch (error) {
      // Never retry once transaction body has started executing to prevent duplicate/partial-commit retries
      if (startedBody && error && typeof error === "object") {
        error.__nonRetryableInTx = true;
      }
      throw error;
    }
  });
}

/**
 * Recalculates DailyActivity for a specific local calendar date (YYYY-MM-DD)
 * inside a transaction without rewriting historical target snapshots.
 */
export async function syncDailyActivityForDate(
  tx,
  dateKey,
  settings,
  { forceTargetUpdate = false } = {}
) {
  if (!isValidDateKey(dateKey)) return null;

  const timezone = settings?.timezone || DEFAULT_TIMEZONE;
  const fallbackTarget = Math.max(
    1,
    Number(settings?.dailyTarget) || DEFAULT_DAILY_TARGET
  );
  const { windowStart, windowEnd } = getUtcBoundsForLocalDate(dateKey);

  const candidates = await tx.task.findMany({
    where: {
      status: TASK_STATUS.COMPLETED,
      completedAt: {
        gte: windowStart,
        lte: windowEnd,
      },
    },
    select: { completedAt: true },
  });

  let completedTaskCount = 0;
  for (const row of candidates) {
    if (
      row.completedAt &&
      toDateKeyInTimezone(row.completedAt, timezone) === dateKey
    ) {
      completedTaskCount += 1;
    }
  }

  const activityDate = parseDateKeyToUtcDate(dateKey);
  const existing = await tx.dailyActivity.findUnique({
    where: { activityDate },
  });

  if (!existing && completedTaskCount === 0) {
    return null;
  }

  const targetTasks =
    existing && !forceTargetUpdate ? existing.targetTasks : fallbackTarget;
  const achieved = completedTaskCount >= targetTasks;

  const upserted = await tx.dailyActivity.upsert({
    where: { activityDate },
    update: {
      completedTaskCount,
      targetTasks,
      achieved,
    },
    create: {
      activityDate,
      completedTaskCount,
      targetTasks,
      achieved,
    },
  });

  return serializeActivity(upserted);
}

/**
 * Rebuilds DailyActivity completedTaskCount values when timezone changes,
 * preserving each existing date's targetTasks snapshot where available.
 */
export async function resyncAllDailyActivities(tx, settings) {
  const timezone = settings.timezone || DEFAULT_TIMEZONE;
  const defaultTarget = Math.max(1, Number(settings.dailyTarget) || 3);

  const [completedTasks, existingActivities] = await Promise.all([
    tx.task.findMany({
      where: { status: TASK_STATUS.COMPLETED, completedAt: { not: null } },
      select: { completedAt: true },
    }),
    tx.dailyActivity.findMany(),
  ]);

  const countsByDate = new Map();
  for (const row of completedTasks) {
    const key = toDateKeyInTimezone(row.completedAt, timezone);
    if (!key) continue;
    countsByDate.set(key, (countsByDate.get(key) || 0) + 1);
  }

  const existingByDate = new Map(
    existingActivities.map((a) => [utcDateToDateKey(a.activityDate), a])
  );

  const allDates = new Set([
    ...countsByDate.keys(),
    ...existingByDate.keys(),
  ]);

  const todayKey = getTodayDateKey(timezone);

  for (const dateKey of allDates) {
    const count = countsByDate.get(dateKey) || 0;
    const prev = existingByDate.get(dateKey);
    const targetTasks =
      dateKey === todayKey || !prev ? defaultTarget : prev.targetTasks;
    const achieved = count >= targetTasks;
    const activityDate = parseDateKeyToUtcDate(dateKey);

    if (prev) {
      await tx.dailyActivity.update({
        where: { id: prev.id },
        data: { completedTaskCount: count, targetTasks, achieved },
      });
    } else if (count > 0) {
      await tx.dailyActivity.create({
        data: {
          activityDate,
          completedTaskCount: count,
          targetTasks,
          achieved,
        },
      });
    }
  }
}

export async function getAllActivities(db = prisma) {
  const rows = await db.dailyActivity.findMany({
    orderBy: { activityDate: "asc" },
  });
  return rows.map(serializeActivity);
}

export async function getBootstrapData() {
  return withTransientDbRetry(async () => {
    const rawSettings = await ensureUserSettings(prisma);

    const [subjects, tasks, activities] = await Promise.all([
      prisma.subject.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.task.findMany({
        orderBy: [{ scheduledDate: "asc" }, { createdAt: "desc" }],
      }),
      prisma.dailyActivity.findMany({ orderBy: { activityDate: "asc" } }),
    ]);

    const settings = serializeSettings(rawSettings);
    const todayKey = getTodayDateKey(settings.timezone);

    return {
      subjects: subjects.map(serializeSubject),
      tasks: tasks.map(serializeTask),
      settings,
      activities: activities.map(serializeActivity),
      todayKey,
    };
  });
}

export function validateSettingsPatch(input) {
  const errors = {};
  const data = {};

  if (input.dailyTarget !== undefined) {
    const target = Number(input.dailyTarget);
    if (!Number.isInteger(target) || target < 1 || target > 20) {
      errors.dailyTarget = "Daily target must be a whole number between 1 and 20.";
    } else {
      data.dailyTarget = target;
    }
  }

  if (input.theme !== undefined) {
    if (!VALID_THEME_PREFERENCES.includes(input.theme)) {
      errors.theme = "Theme must be LIGHT, DARK, or SYSTEM.";
    } else {
      data.theme = input.theme;
    }
  }

  const weekStartValue = input.weekStartsOn ?? input.startOfWeek;
  if (weekStartValue !== undefined) {
    if (weekStartValue !== "MONDAY" && weekStartValue !== "SUNDAY") {
      errors.weekStartsOn = "Week start must be MONDAY or SUNDAY.";
    } else {
      data.weekStartsOn = weekStartValue;
    }
  }

  if (input.dateFormat !== undefined) {
    if (!VALID_DATE_FORMATS.has(input.dateFormat)) {
      errors.dateFormat = "Invalid date display format.";
    } else {
      data.dateFormat = input.dateFormat;
    }
  }

  if (input.timezone !== undefined) {
    if (!VALID_TIMEZONES.has(input.timezone)) {
      errors.timezone = "Unsupported timezone selected.";
    } else {
      data.timezone = input.timezone;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}
