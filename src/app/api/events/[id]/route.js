import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import { EVENT_CATEGORY_META, EVENT_STATUS } from "@/lib/constants";
import { parseDateKeyToUtcDate, utcDateToDateKey } from "@/lib/date-utils";
import { validateEventInput } from "@/lib/event-utils";
import {
  handleApiError,
  isValidId,
  jsonError,
  parseJsonBody,
} from "@/lib/server/api-helpers";
import {
  AppHttpError,
  serializeEvent,
  withTransientDbRetry,
} from "@/lib/server/study-service";

export async function GET(request, context) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid event ID.", 400);

  try {
    const event = await withTransientDbRetry(() =>
      prisma.event.findFirst({ where: { id, userId } })
    );
    if (!event) return jsonError("Calendar event not found.", 404);
    return NextResponse.json(
      { event: serializeEvent(event) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, "Failed to load calendar event.", "GET /api/events/[id]");
  }
}

export async function PATCH(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid event ID.", 400);

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const [existing, subjects] = await withTransientDbRetry(() =>
      Promise.all([
        prisma.event.findFirst({ where: { id, userId } }),
        body.subjectId !== undefined && body.subjectId !== null && body.subjectId !== ""
          ? prisma.subject.findMany({
              where: { userId },
              select: { id: true },
            })
          : Promise.resolve([]),
      ])
    );

    if (!existing) {
      throw new AppHttpError("Calendar event not found.", 404);
    }

    if (
      body.status !== undefined &&
      body.status !== null &&
      body.status !== EVENT_STATUS.PENDING &&
      body.status !== EVENT_STATUS.COMPLETED
    ) {
      throw new AppHttpError("Invalid event status.", 400);
    }

    const existingStartKey = utcDateToDateKey(existing.startDate);
    const existingEndKey = utcDateToDateKey(existing.endDate);
    const nextSubjectId =
      body.subjectId === undefined ? existing.subjectId : body.subjectId || null;

    const effectiveSubjects =
      body.subjectId !== undefined
        ? subjects
        : existing.subjectId
        ? [{ id: existing.subjectId }]
        : [];

    const nextIsAllDay =
      body.isAllDay !== undefined ? Boolean(body.isAllDay) : existing.isAllDay;

    const candidate = {
      title: body.title !== undefined ? body.title : existing.title,
      description:
        body.description !== undefined ? body.description : existing.description,
      category: body.category !== undefined ? body.category : existing.category,
      startDate:
        body.startDate !== undefined ? body.startDate : existingStartKey,
      endDate:
        body.endDate !== undefined
          ? body.endDate ||
            (body.startDate !== undefined ? body.startDate : existingStartKey)
          : body.startDate !== undefined && existingEndKey < body.startDate
          ? body.startDate
          : existingEndKey,
      isAllDay: nextIsAllDay,
      startTime: nextIsAllDay
        ? null
        : body.startTime !== undefined
        ? body.startTime
        : existing.startTime,
      endTime: nextIsAllDay
        ? null
        : body.endTime !== undefined
        ? body.endTime
        : existing.endTime,
      subjectId: nextSubjectId,
    };

    const validation = validateEventInput(candidate, effectiveSubjects);
    if (!validation.isValid) {
      throw new AppHttpError(
        "Invalid calendar event update.",
        400,
        validation.errors
      );
    }

    const { normalized } = validation;

    // Preserve existing completion status when editing unrelated fields; update completedAt only when status toggles
    let nextStatus = existing.status;
    let nextCompletedAt = existing.completedAt;

    if (body.status !== undefined) {
      nextStatus = body.status;
      if (body.status === EVENT_STATUS.COMPLETED) {
        if (existing.status !== EVENT_STATUS.COMPLETED) {
          nextCompletedAt = new Date();
        }
      } else {
        nextCompletedAt = null;
      }
    } else if (
      body.category !== undefined &&
      body.category !== existing.category &&
      existing.status !== EVENT_STATUS.COMPLETED
    ) {
      const nextMeta = EVENT_CATEGORY_META[normalized.category];
      if (nextMeta?.actionable && !existing.status) {
        nextStatus = EVENT_STATUS.PENDING;
      } else if (!nextMeta?.actionable && existing.status === EVENT_STATUS.PENDING) {
        nextStatus = null;
      }
    }

    const updated = await prisma.event.update({
      where: { id },
      data: {
        title: normalized.title,
        description: normalized.description,
        category: normalized.category,
        startDate: parseDateKeyToUtcDate(normalized.startDate),
        endDate: parseDateKeyToUtcDate(normalized.endDate),
        isAllDay: normalized.isAllDay,
        startTime: normalized.startTime,
        endTime: normalized.endTime,
        status: nextStatus,
        completedAt: nextCompletedAt,
        subjectId: normalized.subjectId,
      },
    });

    revalidatePath("/", "layout");
    return NextResponse.json({ event: serializeEvent(updated) });
  } catch (err) {
    return handleApiError(err, "Failed to update calendar event.", "PATCH /api/events/[id]");
  }
}

export async function DELETE(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid event ID.", 400);

  try {
    const existing = await withTransientDbRetry(() =>
      prisma.event.findFirst({ where: { id, userId }, select: { id: true } })
    );
    if (!existing) {
      return jsonError("Calendar event not found.", 404);
    }

    await prisma.event.delete({ where: { id } });

    revalidatePath("/", "layout");
    return NextResponse.json({ deletedId: id });
  } catch (err) {
    return handleApiError(err, "Failed to delete calendar event.", "DELETE /api/events/[id]");
  }
}
