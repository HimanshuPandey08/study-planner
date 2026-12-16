import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import {
  PRIORITIES,
  QUICK_TASK_CATEGORIES,
  QUICK_TASK_STATUS,
} from "@/lib/constants";
import {
  getTodayDateKey,
  isValidDateKey,
  parseDateKeyToUtcDate,
} from "@/lib/date-utils";
import {
  sortQuickTasks,
  validateQuickTaskInput,
} from "@/lib/quick-task-utils";
import {
  handleApiError,
  jsonError,
  parseJsonBody,
} from "@/lib/server/api-helpers";
import {
  ensureUserSettings,
  serializeQuickTask,
  withTransientDbRetry,
} from "@/lib/server/study-service";

export async function GET(request) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const category = searchParams.get("category");
  const priority = searchParams.get("priority");
  const search = searchParams.get("search")?.trim();
  const from = searchParams.get("from")?.trim();
  const to = searchParams.get("to")?.trim();

  if (from && !isValidDateKey(from)) {
    return jsonError("Invalid 'from' date parameter.", 400);
  }
  if (to && !isValidDateKey(to)) {
    return jsonError("Invalid 'to' date parameter.", 400);
  }

  try {
    const settings = await withTransientDbRetry(() =>
      ensureUserSettings(prisma, userId)
    );
    const todayKey = getTodayDateKey(settings.timezone);

    const where = { userId };

    if (category && category !== "ALL") {
      if (!QUICK_TASK_CATEGORIES[category]) {
        return jsonError("Invalid quick task category filter.", 400);
      }
      where.category = category;
    }

    if (priority && priority !== "ALL") {
      if (!PRIORITIES[priority]) {
        return jsonError("Invalid quick task priority filter.", 400);
      }
      where.priority = priority;
    }

    if (status && status !== "ALL") {
      if (status === "OVERDUE") {
        where.status = QUICK_TASK_STATUS.PENDING;
        where.dueDate = { lt: parseDateKeyToUtcDate(todayKey) };
      } else if (status === "TODAY") {
        where.status = QUICK_TASK_STATUS.PENDING;
        where.dueDate = { equals: parseDateKeyToUtcDate(todayKey) };
      } else if (status === "UPCOMING") {
        where.status = QUICK_TASK_STATUS.PENDING;
        where.dueDate = { gt: parseDateKeyToUtcDate(todayKey) };
      } else if (
        status === QUICK_TASK_STATUS.PENDING ||
        status === QUICK_TASK_STATUS.COMPLETED
      ) {
        where.status = status;
      } else {
        return jsonError("Invalid quick task status filter.", 400);
      }
    }

    if (from || to) {
      where.dueDate = {
        ...(where.dueDate || {}),
        ...(from ? { gte: parseDateKeyToUtcDate(from) } : {}),
        ...(to ? { lte: parseDateKeyToUtcDate(to) } : {}),
      };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const rows = await withTransientDbRetry(() =>
      prisma.quickTask.findMany({
        where,
        orderBy: [{ createdAt: "desc" }],
      })
    );

    const quickTasks = sortQuickTasks(rows.map(serializeQuickTask), todayKey);

    return NextResponse.json(
      { quickTasks },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(
      error,
      "Failed to load quick tasks.",
      "GET /api/quick-tasks"
    );
  }
}

export async function POST(request) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const validation = validateQuickTaskInput(body);
    if (!validation.isValid) {
      return jsonError("Invalid quick task input.", 400, validation.errors);
    }

    const { normalized } = validation;

    const created = await prisma.quickTask.create({
      data: {
        userId,
        title: normalized.title,
        description: normalized.description,
        dueDate: parseDateKeyToUtcDate(normalized.dueDate),
        priority: normalized.priority,
        category: normalized.category,
        status: QUICK_TASK_STATUS.PENDING,
        completedAt: null,
      },
    });

    revalidatePath("/", "layout");
    return NextResponse.json(
      { quickTask: serializeQuickTask(created) },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(
      err,
      "Failed to create quick task.",
      "POST /api/quick-tasks"
    );
  }
}
