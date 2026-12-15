import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import { PRIORITIES, TASK_STATUS } from "@/lib/constants";
import { isValidDateKey, parseDateKeyToUtcDate } from "@/lib/date-utils";
import { validateTaskInput } from "@/lib/task-utils";
import {
  handleApiError,
  isValidId,
  jsonError,
  parseJsonBody,
} from "@/lib/server/api-helpers";
import {
  serializeTask,
  withTransientDbRetry,
} from "@/lib/server/study-service";

export async function GET(request) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const subjectId = searchParams.get("subjectId");
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");
  const search = searchParams.get("search")?.trim();

  const where = { userId };

  if (date) {
    if (!isValidDateKey(date)) return jsonError("Invalid date parameter.", 400);
    where.scheduledDate = parseDateKeyToUtcDate(date);
  } else if (from || to) {
    const range = {};
    if (from) {
      if (!isValidDateKey(from)) return jsonError("Invalid from date.", 400);
      range.gte = parseDateKeyToUtcDate(from);
    }
    if (to) {
      if (!isValidDateKey(to)) return jsonError("Invalid to date.", 400);
      range.lte = parseDateKeyToUtcDate(to);
    }
    where.scheduledDate = range;
  }

  if (subjectId === "UNASSIGNED") {
    where.subjectId = null;
  } else if (subjectId && subjectId !== "ALL") {
    if (!isValidId(subjectId)) return jsonError("Invalid subjectId filter.", 400);
    where.subjectId = subjectId;
  }

  if (status && status !== "ALL") {
    if (status !== TASK_STATUS.PENDING && status !== TASK_STATUS.COMPLETED) {
      return jsonError("Invalid status filter.", 400);
    }
    where.status = status;
  }

  if (priority && priority !== "ALL") {
    if (!PRIORITIES[priority]) return jsonError("Invalid priority filter.", 400);
    where.priority = priority;
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
      { notes: { contains: search, mode: "insensitive" } },
    ];
  }

  try {
    const tasks = await withTransientDbRetry(() =>
      prisma.task.findMany({
        where,
        orderBy: [{ scheduledDate: "asc" }, { createdAt: "desc" }],
      })
    );
    return NextResponse.json(
      { tasks: tasks.map(serializeTask) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, "Failed to load tasks.");
  }
}

export async function POST(request) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const subjects = await withTransientDbRetry(() =>
      prisma.subject.findMany({
        where: { userId },
        select: { id: true },
      })
    );
    const normalizedInput = {
      ...body,
      subjectId: body.subjectId || null,
    };

    const validation = validateTaskInput(normalizedInput, subjects, {
      allowUnassigned: true,
    });
    if (!validation.isValid) {
      return jsonError("Invalid task input.", 400, validation.errors);
    }

    const created = await prisma.task.create({
      data: {
        userId,
        title: body.title.trim(),
        description:
          typeof body.description === "string" && body.description.trim()
            ? body.description.trim()
            : null,
        notes:
          typeof body.notes === "string" && body.notes.trim()
            ? body.notes.trim()
            : null,
        scheduledDate: parseDateKeyToUtcDate(body.scheduledDate),
        estimatedMinutes: Number(body.estimatedMinutes),
        actualMinutes:
          body.actualMinutes !== undefined &&
          body.actualMinutes !== null &&
          body.actualMinutes !== ""
            ? Number(body.actualMinutes)
            : null,
        priority: body.priority,
        status: TASK_STATUS.PENDING,
        completedAt: null,
        subjectId: normalizedInput.subjectId,
      },
    });

    revalidatePath("/", "layout");
    return NextResponse.json(
      { task: serializeTask(created) },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err, "Failed to create task.");
  }
}
