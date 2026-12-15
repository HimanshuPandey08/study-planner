import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import { TASK_STATUS } from "@/lib/constants";
import {
  getTodayDateKey,
  isValidDateKey,
  parseDateKeyToUtcDate,
  toDateKeyInTimezone,
  utcDateToDateKey,
} from "@/lib/date-utils";
import { validateTaskInput } from "@/lib/task-utils";
import {
  handleApiError,
  isValidId,
  jsonError,
  parseJsonBody,
} from "@/lib/server/api-helpers";
import {
  AppHttpError,
  ensureUserSettings,
  getAllActivities,
  runDbTransaction,
  serializeTask,
  syncDailyActivityForDate,
  withTransientDbRetry,
} from "@/lib/server/study-service";

export async function GET(request, context) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid task ID.", 400);

  try {
    const task = await withTransientDbRetry(() =>
      prisma.task.findFirst({ where: { id, userId } })
    );
    if (!task) return jsonError("Task not found.", 404);
    return NextResponse.json(
      { task: serializeTask(task) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, "Failed to load task.");
  }
}

export async function PATCH(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid task ID.", 400);

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const [settings, subjects] = await withTransientDbRetry(() =>
      Promise.all([
        ensureUserSettings(prisma, userId),
        body.subjectId
          ? prisma.subject.findMany({
              where: { userId },
              select: { id: true },
            })
          : Promise.resolve([]),
      ])
    );

    const todayKey = getTodayDateKey(settings.timezone);

    const updatedTask = await runDbTransaction(async (tx) => {
      const existing = await tx.task.findFirst({ where: { id, userId } });
      if (!existing) {
        throw new AppHttpError("Task not found.", 404);
      }

      const existingScheduledKey = utcDateToDateKey(existing.scheduledDate);

      if (
        body.status !== undefined &&
        body.status !== TASK_STATUS.PENDING &&
        body.status !== TASK_STATUS.COMPLETED
      ) {
        throw new AppHttpError("Invalid task status.", 400);
      }

      // Past tasks are strictly locked/read-only (view and delete only)
      if (existingScheduledKey < todayKey) {
        throw new AppHttpError(
          "Past tasks are locked and cannot be edited, completed, or reopened.",
          400
        );
      }

      const nextSubjectId =
        body.subjectId === undefined
          ? existing.subjectId
          : body.subjectId || null;

      const effectiveSubjects =
        body.subjectId !== undefined
          ? subjects
          : existing.subjectId
          ? [{ id: existing.subjectId }]
          : [];

      const candidate = {
        title: body.title !== undefined ? body.title : existing.title,
        subjectId: nextSubjectId,
        scheduledDate:
          body.scheduledDate !== undefined
            ? body.scheduledDate
            : existingScheduledKey,
        estimatedMinutes:
          body.estimatedMinutes !== undefined
            ? body.estimatedMinutes
            : existing.estimatedMinutes,
        actualMinutes:
          body.actualMinutes !== undefined
            ? body.actualMinutes
            : existing.actualMinutes,
        priority:
          body.priority !== undefined ? body.priority : existing.priority,
      };

      const validation = validateTaskInput(candidate, effectiveSubjects, {
        allowUnassigned: true,
      });
      if (!validation.isValid) {
        throw new AppHttpError("Invalid task update.", 400, validation.errors);
      }

      const nextStatus = body.status ?? existing.status;

      // Completed tasks retain their historical completion date unless reopened on today
      if (
        existing.status === TASK_STATUS.COMPLETED &&
        candidate.scheduledDate !== existingScheduledKey
      ) {
        throw new AppHttpError(
          "Completed tasks cannot be moved to another scheduled date. Reopen the task first.",
          400
        );
      }

      // Enforce Phase 6 rule: completion/reopening allowed ONLY on the task's scheduled date (today)
      if (nextStatus !== existing.status) {
        if (existingScheduledKey > todayKey || candidate.scheduledDate > todayKey) {
          throw new AppHttpError(
            "Future tasks cannot be completed before their scheduled date.",
            400
          );
        }
        if (candidate.scheduledDate !== todayKey) {
          throw new AppHttpError(
            "Tasks can only be completed or reopened on their scheduled date.",
            400
          );
        }
      }

      const oldCompletedKey = existing.completedAt
        ? toDateKeyInTimezone(existing.completedAt, settings.timezone)
        : null;

      let nextCompletedAt = existing.completedAt;
      let nextActualMinutes =
        candidate.actualMinutes === "" || candidate.actualMinutes === undefined
          ? existing.actualMinutes
          : candidate.actualMinutes === null
          ? null
          : Number(candidate.actualMinutes);

      // Server exclusively controls completion timestamps; never trust client-supplied completedAt
      if (
        nextStatus === TASK_STATUS.COMPLETED &&
        existing.status !== TASK_STATUS.COMPLETED
      ) {
        nextCompletedAt = new Date();
        nextActualMinutes =
          nextActualMinutes ?? Number(candidate.estimatedMinutes);
      } else if (
        nextStatus === TASK_STATUS.PENDING &&
        existing.status !== TASK_STATUS.PENDING
      ) {
        nextCompletedAt = null;
      }

      const updated = await tx.task.update({
        where: { id },
        data: {
          title: candidate.title.trim(),
          description:
            body.description === undefined
              ? existing.description
              : typeof body.description === "string" && body.description.trim()
              ? body.description.trim()
              : null,
          notes:
            body.notes === undefined
              ? existing.notes
              : typeof body.notes === "string" && body.notes.trim()
              ? body.notes.trim()
              : null,
          scheduledDate: parseDateKeyToUtcDate(candidate.scheduledDate),
          estimatedMinutes: Number(candidate.estimatedMinutes),
          actualMinutes: nextActualMinutes,
          priority: candidate.priority,
          status: nextStatus,
          completedAt: nextCompletedAt,
          subjectId: nextSubjectId,
        },
      });

      const newCompletedKey = updated.completedAt
        ? toDateKeyInTimezone(updated.completedAt, settings.timezone)
        : null;

      const affectedDates = new Set();
      if (oldCompletedKey) affectedDates.add(oldCompletedKey);
      if (newCompletedKey) affectedDates.add(newCompletedKey);

      for (const dateKey of affectedDates) {
        if (isValidDateKey(dateKey)) {
          await syncDailyActivityForDate(tx, userId, dateKey, settings);
        }
      }

      return serializeTask(updated);
    });

    const activities = await withTransientDbRetry(() =>
      getAllActivities(prisma, userId)
    );
    revalidatePath("/", "layout");
    return NextResponse.json({ task: updatedTask, activities });
  } catch (err) {
    return handleApiError(err, "Failed to update task.");
  }
}

export async function DELETE(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid task ID.", 400);

  try {
    const settings = await withTransientDbRetry(() =>
      ensureUserSettings(prisma, userId)
    );

    await runDbTransaction(async (tx) => {
      const existing = await tx.task.findFirst({ where: { id, userId } });
      if (!existing) {
        throw new AppHttpError("Task not found.", 404);
      }

      const affectedDateKey =
        existing.status === TASK_STATUS.COMPLETED && existing.completedAt
          ? toDateKeyInTimezone(existing.completedAt, settings.timezone)
          : null;

      await tx.task.delete({ where: { id } });

      if (affectedDateKey) {
        await syncDailyActivityForDate(tx, userId, affectedDateKey, settings);
      }
    });

    const activities = await withTransientDbRetry(() =>
      getAllActivities(prisma, userId)
    );
    revalidatePath("/", "layout");
    return NextResponse.json({ deletedId: id, activities });
  } catch (err) {
    return handleApiError(err, "Failed to delete task.");
  }
}
