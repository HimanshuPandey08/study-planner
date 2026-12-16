import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import { QUICK_TASK_STATUS } from "@/lib/constants";
import { parseDateKeyToUtcDate, utcDateToDateKey } from "@/lib/date-utils";
import { validateQuickTaskInput } from "@/lib/quick-task-utils";
import {
  handleApiError,
  isValidId,
  jsonError,
  parseJsonBody,
} from "@/lib/server/api-helpers";
import {
  AppHttpError,
  serializeQuickTask,
  withTransientDbRetry,
} from "@/lib/server/study-service";

export async function GET(request, context) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid quick task ID.", 400);

  try {
    const row = await withTransientDbRetry(() =>
      prisma.quickTask.findFirst({ where: { id, userId } })
    );
    if (!row) return jsonError("Quick task not found.", 404);
    return NextResponse.json(
      { quickTask: serializeQuickTask(row) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(
      error,
      "Failed to load quick task.",
      "GET /api/quick-tasks/[id]"
    );
  }
}

export async function PATCH(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid quick task ID.", 400);

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const existing = await withTransientDbRetry(() =>
      prisma.quickTask.findFirst({ where: { id, userId } })
    );
    if (!existing) {
      throw new AppHttpError("Quick task not found.", 404);
    }

    if (
      body.status !== undefined &&
      body.status !== QUICK_TASK_STATUS.PENDING &&
      body.status !== QUICK_TASK_STATUS.COMPLETED
    ) {
      throw new AppHttpError("Invalid quick task status.", 400);
    }

    const candidate = {
      title: body.title !== undefined ? body.title : existing.title,
      description:
        body.description !== undefined ? body.description : existing.description,
      dueDate:
        body.dueDate !== undefined
          ? body.dueDate
          : utcDateToDateKey(existing.dueDate),
      priority: body.priority !== undefined ? body.priority : existing.priority,
      category: body.category !== undefined ? body.category : existing.category,
    };

    const validation = validateQuickTaskInput(candidate);
    if (!validation.isValid) {
      throw new AppHttpError(
        "Invalid quick task update.",
        400,
        validation.errors
      );
    }

    const { normalized } = validation;
    const nextStatus = body.status ?? existing.status;

    // Server controls completedAt; preserve existing timestamp when editing unrelated fields
    let nextCompletedAt = existing.completedAt;
    if (
      nextStatus === QUICK_TASK_STATUS.COMPLETED &&
      existing.status !== QUICK_TASK_STATUS.COMPLETED
    ) {
      nextCompletedAt = new Date();
    } else if (
      nextStatus === QUICK_TASK_STATUS.PENDING &&
      existing.status !== QUICK_TASK_STATUS.PENDING
    ) {
      nextCompletedAt = null;
    }

    const updated = await prisma.quickTask.update({
      where: { id },
      data: {
        title: normalized.title,
        description: normalized.description,
        dueDate: parseDateKeyToUtcDate(normalized.dueDate),
        priority: normalized.priority,
        category: normalized.category,
        status: nextStatus,
        completedAt: nextCompletedAt,
      },
    });

    revalidatePath("/", "layout");
    return NextResponse.json({ quickTask: serializeQuickTask(updated) });
  } catch (err) {
    return handleApiError(
      err,
      "Failed to update quick task.",
      "PATCH /api/quick-tasks/[id]"
    );
  }
}

export async function DELETE(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid quick task ID.", 400);

  try {
    const existing = await withTransientDbRetry(() =>
      prisma.quickTask.findFirst({ where: { id, userId }, select: { id: true } })
    );
    if (!existing) {
      return jsonError("Quick task not found.", 404);
    }

    await prisma.quickTask.delete({ where: { id } });

    revalidatePath("/", "layout");
    return NextResponse.json({ deletedId: id });
  } catch (err) {
    return handleApiError(
      err,
      "Failed to delete quick task.",
      "DELETE /api/quick-tasks/[id]"
    );
  }
}
