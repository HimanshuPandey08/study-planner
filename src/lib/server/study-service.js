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
import { expandRestDaysToDateMap } from "@/lib/rest-day-utils";
import { calculateStreakMetrics } from "@/lib/streak-utils";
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

export function serializeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username || null,
    displayUsername: user.displayUsername || user.username || null,
    createdAt:
      user.createdAt instanceof Date
        ? user.createdAt.toISOString()
        : user.createdAt || null,
  };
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

export function serializeRestDay(restDay) {
  return {
    id: restDay.id,
    startDate: utcDateToDateKey(restDay.startDate),
    endDate: utcDateToDateKey(restDay.endDate),
    reason: restDay.reason || "",
    createdAt: restDay.createdAt.toISOString(),
    updatedAt: restDay.updatedAt.toISOString(),
  };
}

export function serializeEvent(event) {
  const startDate = utcDateToDateKey(event.startDate);
  const endDate = utcDateToDateKey(event.endDate) || startDate;
  return {
    id: event.id,
    title: event.title,
    description: event.description || "",
    category: event.category,
    startDate,
    endDate,
    isMultiDay: Boolean(startDate && endDate && endDate > startDate),
    startTime: event.isAllDay ? null : event.startTime || null,
    endTime: event.isAllDay ? null : event.endTime || null,
    isAllDay: Boolean(event.isAllDay),
    status: event.status ?? null,
    completedAt: event.completedAt ? event.completedAt.toISOString() : null,
    subjectId: event.subjectId ?? null,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

export function serializeQuickTask(quickTask) {
  return {
    id: quickTask.id,
    title: quickTask.title,
    description: quickTask.description || "",
    dueDate: utcDateToDateKey(quickTask.dueDate),
    priority: quickTask.priority,
    category: quickTask.category,
    status: quickTask.status,
    completedAt: quickTask.completedAt
      ? quickTask.completedAt.toISOString()
      : null,
    createdAt: quickTask.createdAt.toISOString(),
    updatedAt: quickTask.updatedAt.toISOString(),
  };
}

export async function ensureUserSettings(db = prisma, userId) {
  if (!userId) {
    throw new AppHttpError("Authenticated user ID is required.", 401);
  }

  return db.userSettings.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      dailyTarget: DEFAULT_DAILY_TARGET,
      theme: "SYSTEM",
      timezone: DEFAULT_TIMEZONE,
      weekStartsOn: "MONDAY",
      dateFormat: "MMM D, YYYY",
    },
  });
}

const TRANSIENT_NETWORK_CODES = new Set([
  "ECONNRESET",
  "ETIMEDOUT",
  "ECONNREFUSED",
  "EPIPE",
  "ECONNABORTED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
]);

const TRANSIENT_PRISMA_CODES = new Set([
  "P1001",
  "P1002",
  "P1008",
  "P1017",
  "P2024",
]);

const TRANSIENT_PG_CODES = new Set([
  "57P01",
  "57P02",
  "57P03",
  "53300",
  "08000",
  "08003",
  "08006",
]);

const NON_RETRYABLE_PRISMA_CODES = new Set(["P2002", "P2003", "P2025"]);

function isSingleErrorTransient(err, allowAuth500 = true) {
  if (!err || typeof err !== "object") return false;
  if (err instanceof AppHttpError && err.statusCode < 500) return false;
  if (NON_RETRYABLE_PRISMA_CODES.has(err.code)) return false;

  const ctorName = err.constructor?.name || err.name || "";
  if (ctorName === "APIError") {
    if (typeof err.statusCode === "number" && err.statusCode < 500) {
      return false;
    }
    if (
      allowAuth500 &&
      (err.statusCode >= 500 ||
        err.status === "INTERNAL_SERVER_ERROR" ||
        err.body?.code === "INTERNAL_SERVER_ERROR")
    ) {
      return true;
    }
  }

  if (ctorName === "ErrorEvent") return true;

  const code = err.code || err.errorCode;
  if (
    TRANSIENT_NETWORK_CODES.has(code) ||
    TRANSIENT_PRISMA_CODES.has(code) ||
    TRANSIENT_PG_CODES.has(code)
  ) {
    return true;
  }

  const msg = String(err.message || err.reason || "").toLowerCase();
  return (
    msg.includes("connection terminated unexpectedly") ||
    msg.includes("connection ended unexpectedly") ||
    msg.includes("server has closed the connection") ||
    msg.includes("non-101 status code") ||
    msg.includes("fetch failed") ||
    msg.includes("socket hang up") ||
    msg.includes("websocket") ||
    msg.includes("cannot reach database server") ||
    msg.includes("timeout exceeded when trying to connect") ||
    msg.includes("terminating connection due to administrator command") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout")
  );
}

export function isTransientNeonError(error) {
  if (!error || error.__nonRetryableInTx) return false;

  let cursor = error;
  for (let depth = 0; depth < 4 && cursor; depth += 1) {
    if (isSingleErrorTransient(cursor)) {
      return true;
    }
    cursor = cursor.cause;
  }
  return false;
}

export async function withTransientDbRetry(fn, delaysOrOptions = [250, 700, 1500]) {
  const delays = Array.isArray(delaysOrOptions)
    ? delaysOrOptions
    : delaysOrOptions?.delays || [250, 700, 1500];
  const jitterMs = Array.isArray(delaysOrOptions)
    ? 120
    : delaysOrOptions?.jitterMs ?? 120;

  let lastError;
  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt === delays.length || !isTransientNeonError(error)) {
        throw error;
      }
      const waitMs =
        delays[attempt] + (jitterMs > 0 ? Math.floor(Math.random() * jitterMs) : 0);
      if (process.env.NODE_ENV !== "production") {
        console.warn("[StudyPlanner Transient DB Retry]", {
          attempt: attempt + 1,
          waitMs,
          name: error?.name || error?.constructor?.name,
          code: error?.code,
          message: String(error?.message || "").replace(
            /postgres(?:ql)?:\/\/[^\s"']+/gi,
            "[REDACTED_CONNECTION_URL]"
          ),
        });
      }
      await new Promise((resolve) => setTimeout(resolve, waitMs));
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
      if (startedBody && error && typeof error === "object") {
        error.__nonRetryableInTx = true;
      }
      throw error;
    }
  });
}

/**
 * Recalculates DailyActivity for a specific user + local calendar date (YYYY-MM-DD)
 * inside a transaction without rewriting historical target snapshots.
 */
export async function syncDailyActivityForDate(
  tx,
  userId,
  dateKey,
  settings,
  { forceTargetUpdate = false } = {}
) {
  if (!userId || !isValidDateKey(dateKey)) return null;

  const timezone = settings?.timezone || DEFAULT_TIMEZONE;
  const fallbackTarget = Math.max(
    1,
    Number(settings?.dailyTarget) || DEFAULT_DAILY_TARGET
  );
  const { windowStart, windowEnd } = getUtcBoundsForLocalDate(dateKey);

  const activityDate = parseDateKeyToUtcDate(dateKey);

  const [candidates, restCoverage, existing] = await Promise.all([
    tx.task.findMany({
      where: {
        userId,
        status: TASK_STATUS.COMPLETED,
        completedAt: {
          gte: windowStart,
          lte: windowEnd,
        },
      },
      select: { completedAt: true },
    }),
    tx.restDay.findFirst({
      where: {
        userId,
        startDate: { lte: activityDate },
        endDate: { gte: activityDate },
      },
      select: { id: true },
    }),
    tx.dailyActivity.findUnique({
      where: {
        userId_activityDate: {
          userId,
          activityDate,
        },
      },
    }),
  ]);

  let completedTaskCount = 0;
  for (const row of candidates) {
    if (
      row.completedAt &&
      toDateKeyInTimezone(row.completedAt, timezone) === dateKey
    ) {
      completedTaskCount += 1;
    }
  }

  if (!existing && completedTaskCount === 0) {
    return null;
  }

  const targetTasks =
    existing && !forceTargetUpdate ? existing.targetTasks : fallbackTarget;
  // Rest days never count as productive days
  const achieved = !restCoverage && completedTaskCount >= targetTasks;

  const upserted = await tx.dailyActivity.upsert({
    where: {
      userId_activityDate: {
        userId,
        activityDate,
      },
    },
    update: {
      completedTaskCount,
      targetTasks,
      achieved,
    },
    create: {
      userId,
      activityDate,
      completedTaskCount,
      targetTasks,
      achieved,
    },
  });

  return serializeActivity(upserted);
}

/**
 * Rebuilds a user's DailyActivity completedTaskCount values when timezone changes,
 * preserving each existing date's targetTasks snapshot and excluding rest days from achieved.
 */
export async function resyncAllDailyActivities(tx, userId, settings) {
  if (!userId) return;

  const timezone = settings.timezone || DEFAULT_TIMEZONE;
  const defaultTarget = Math.max(1, Number(settings.dailyTarget) || 3);

  const [completedTasks, existingActivities, rawRestDays] = await Promise.all([
    tx.task.findMany({
      where: { userId, status: TASK_STATUS.COMPLETED, completedAt: { not: null } },
      select: { completedAt: true },
    }),
    tx.dailyActivity.findMany({ where: { userId } }),
    tx.restDay.findMany({ where: { userId } }),
  ]);

  const restInfoByDate = expandRestDaysToDateMap(rawRestDays.map(serializeRestDay));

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
    const achieved = !restInfoByDate.has(dateKey) && count >= targetTasks;
    const activityDate = parseDateKeyToUtcDate(dateKey);

    if (prev) {
      await tx.dailyActivity.update({
        where: { id: prev.id },
        data: { completedTaskCount: count, targetTasks, achieved },
      });
    } else if (count > 0) {
      await tx.dailyActivity.create({
        data: {
          userId,
          activityDate,
          completedTaskCount: count,
          targetTasks,
          achieved,
        },
      });
    }
  }
}

export async function getAllActivities(db = prisma, userId) {
  const rows = await db.dailyActivity.findMany({
    where: { userId },
    orderBy: { activityDate: "asc" },
  });
  return rows.map(serializeActivity);
}

export async function getAllRestDays(db = prisma, userId) {
  const rows = await db.restDay.findMany({
    where: { userId },
    orderBy: { startDate: "asc" },
  });
  return rows.map(serializeRestDay);
}

export async function getBootstrapData(userId, sessionUser = null) {
  if (!userId) {
    throw new AppHttpError("Authentication required.", 401);
  }

  return withTransientDbRetry(async () => {
    const rawSettings = await ensureUserSettings(prisma, userId);

    const [subjects, tasks, activities, rawRestDays, rawEvents, rawQuickTasks, dbUser] =
      await Promise.all([
        prisma.subject.findMany({
          where: { userId },
          orderBy: { createdAt: "asc" },
        }),
        prisma.task.findMany({
          where: { userId },
          orderBy: [{ scheduledDate: "asc" }, { createdAt: "desc" }],
        }),
        prisma.dailyActivity.findMany({
          where: { userId },
          orderBy: { activityDate: "asc" },
        }),
        prisma.restDay.findMany({
          where: { userId },
          orderBy: { startDate: "asc" },
        }),
        prisma.event.findMany({
          where: { userId },
          orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
        }),
        prisma.quickTask.findMany({
          where: { userId },
          orderBy: [{ createdAt: "desc" }],
        }),
        sessionUser
          ? Promise.resolve(sessionUser)
          : prisma.user.findUnique({
              where: { id: userId },
              select: {
                id: true,
                name: true,
                email: true,
                username: true,
                displayUsername: true,
                createdAt: true,
              },
            }),
      ]);

    const settings = serializeSettings(rawSettings);
    const todayKey = getTodayDateKey(settings.timezone);
    const serializedSubjects = subjects.map(serializeSubject);
    const serializedTasks = tasks.map(serializeTask);
    const serializedActivities = activities.map(serializeActivity);
    const serializedRestDays = rawRestDays.map(serializeRestDay);
    const serializedEvents = rawEvents.map(serializeEvent);
    const serializedQuickTasks = rawQuickTasks.map(serializeQuickTask);

    const computedStreak = calculateStreakMetrics(
      serializedTasks,
      todayKey,
      settings.dailyTarget,
      settings.timezone,
      serializedActivities,
      serializedRestDays
    );

    return {
      user: serializeUser(dbUser),
      subjects: serializedSubjects,
      tasks: serializedTasks,
      activities: serializedActivities,
      restDays: serializedRestDays,
      events: serializedEvents,
      quickTasks: serializedQuickTasks,
      settings,
      todayKey,
      streakSummary: {
        dailyTarget: computedStreak.dailyTarget,
        currentStreak: computedStreak.currentStreak,
        longestStreak: computedStreak.longestStreak,
        totalProductiveDays: computedStreak.totalProductiveDays,
        completedToday: computedStreak.completedToday,
        remainingForGoal: computedStreak.remainingForGoal,
        goalMet: computedStreak.goalMet,
        goalProgressPercent: computedStreak.goalProgressPercent,
        isTodayProductive: computedStreak.isTodayProductive,
        isTodayRestDay: computedStreak.isTodayRestDay,
        todayRestInfo: computedStreak.todayRestInfo,
      },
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
