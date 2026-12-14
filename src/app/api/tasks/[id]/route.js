import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { TASK_STATUS } from "@/lib/constants";
import {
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

export async function GET(_request, context) {
  await connection();
  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid task ID.", 400);

  try {
    const task = await withTransientDbRetry(() =>
      prisma.task.findUnique({ where: { id } })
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
  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid task ID.", 400);

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const [settings, subjects] = await withTransientDbRetry(() =>
      Promise.all([
        ensureUserSettings(prisma),
        body.subjectId
          ? prisma.subject.findMany({ select: { id: true } })
          : Promise.resolve([]),
      ])
    );

    const updatedTask = await runDbTransaction(async (tx) => {
      const existing = await tx.task.findUnique({ where: { id } });
      if (!existing) {
        throw new AppHttpError("Task not found.", 404);
      }

      // Validate explicit status if supplied
      if (
        body.status !== undefined &&
        body.status !== TASK_STATUS.PENDING &&
        body.status !== TASK_STATUS.COMPLETED
      ) {
        throw new AppHttpError("Invalid task status.", 400);
      }

      const nextSubjectId =
        body.subjectId === undefined
          ? existing.subjectId
          : body.subjectId || null;

      const effectiveSubjects =
        nextSubjectId && subjects.length === 0
          ? [{ id: existing.subjectId }]
          : subjects;

      const candidate = {
        title: body.title !== undefined ? body.title : existing.title,
        subjectId: nextSubjectId,
        scheduledDate:
          body.scheduledDate !== undefined
            ? body.scheduledDate
            : utcDateToDateKey(existing.scheduledDate),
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

      if (
        nextStatus === TASK_STATUS.COMPLETED &&
        existing.status !== TASK_STATUS.COMPLETED
      ) {
        // Allow optional explicit ISO timestamp only if valid, otherwise current instant
        if (body.completedAt) {
          const parsed = new Date(body.completedAt);
          if (Number.isNaN(parsed.getTime())) {
            throw new AppHttpError("Invalid completedAt timestamp.", 400);
          }
          nextCompletedAt = parsed;
        } else {
          nextCompletedAt = new Date();
        }
        nextActualMinutes =
          nextActualMinutes ?? Number(candidate.estimatedMinutes);
      } else if (nextStatus === TASK_STATUS.PENDING) {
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
          await syncDailyActivityForDate(tx, dateKey, settings);
        }
      }

      return serializeTask(updated);
    });

    const activities = await withTransientDbRetry(() =>
      getAllActivities(prisma)
    );
    revalidatePath("/", "layout");
    return NextResponse.json({ task: updatedTask, activities });
  } catch (err) {
    return handleApiError(err, "Failed to update task.");
  }
}

export async function DELETE(_request, context) {
  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid task ID.", 400);

  try {
    const settings = await withTransientDbRetry(() =>
      ensureUserSettings(prisma)
    );

    await runDbTransaction(async (tx) => {
      const existing = await tx.task.findUnique({ where: { id } });
      if (!existing) {
        throw new AppHttpError("Task not found.", 404);
      }

      const affectedDateKey =
        existing.status === TASK_STATUS.COMPLETED && existing.completedAt
          ? toDateKeyInTimezone(existing.completedAt, settings.timezone)
          : null;

      await tx.task.delete({ where: { id } });

      if (affectedDateKey) {
        await syncDailyActivityForDate(tx, affectedDateKey, settings);
      }
    });

    const activities = await withTransientDbRetry(() =>
      getAllActivities(prisma)
    );
    revalidatePath("/", "layout");
    return NextResponse.json({ deletedId: id, activities });
  } catch (err) {
    return handleApiError(err, "Failed to delete task.");
  }
}
