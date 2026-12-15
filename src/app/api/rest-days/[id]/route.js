import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import {
  getTodayDateKey,
  parseDateKeyToUtcDate,
  utcDateToDateKey,
} from "@/lib/date-utils";
import { validateRestDayInput } from "@/lib/rest-day-utils";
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
  getAllRestDays,
  runDbTransaction,
  serializeRestDay,
  syncDailyActivityForDate,
  withTransientDbRetry,
} from "@/lib/server/study-service";

export async function GET(request, context) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid rest-day ID.", 400);

  try {
    const row = await withTransientDbRetry(() =>
      prisma.restDay.findFirst({ where: { id, userId } })
    );
    if (!row) return jsonError("Rest period not found.", 404);
    return NextResponse.json(
      { restDay: serializeRestDay(row) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, "Failed to load rest period.");
  }
}

export async function PATCH(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid rest-day ID.", 400);

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const settings = await withTransientDbRetry(() =>
      ensureUserSettings(prisma, userId)
    );
    const todayKey = getTodayDateKey(settings.timezone);

    const updated = await runDbTransaction(async (tx) => {
      const existingAllRaw = await tx.restDay.findMany({
        where: { userId },
        orderBy: { startDate: "asc" },
      });
      const existingAll = existingAllRaw.map(serializeRestDay);
      const existing = existingAll.find((r) => r.id === id);

      if (!existing) {
        throw new AppHttpError("Rest period not found.", 404);
      }

      const candidate = {
        startDate:
          body.startDate !== undefined ? body.startDate : existing.startDate,
        endDate: body.endDate !== undefined ? body.endDate : existing.endDate,
        reason: body.reason !== undefined ? body.reason : existing.reason,
      };

      const validation = validateRestDayInput(candidate, todayKey, {
        existingRestDay: existing,
        allRestDays: existingAll,
      });

      if (!validation.isValid) {
        const message =
          validation.errors.overlap ||
          validation.errors.startDate ||
          validation.errors.endDate ||
          validation.errors.reason ||
          "Invalid rest period update.";
        throw new AppHttpError(
          message,
          validation.errors.overlap ? 409 : 400,
          validation.errors
        );
      }

      const row = await tx.restDay.update({
        where: { id },
        data: {
          startDate: parseDateKeyToUtcDate(validation.normalized.startDate),
          endDate: parseDateKeyToUtcDate(validation.normalized.endDate),
          reason: validation.normalized.reason,
        },
      });

      const touchesToday =
        (existing.startDate <= todayKey && existing.endDate >= todayKey) ||
        (validation.normalized.startDate <= todayKey &&
          validation.normalized.endDate >= todayKey);

      if (touchesToday) {
        await syncDailyActivityForDate(tx, userId, todayKey, settings);
      }

      return serializeRestDay(row);
    });

    const [restDays, activities] = await withTransientDbRetry(() =>
      Promise.all([getAllRestDays(prisma, userId), getAllActivities(prisma, userId)])
    );

    revalidatePath("/", "layout");
    return NextResponse.json({ restDay: updated, restDays, activities });
  } catch (err) {
    return handleApiError(err, "Failed to update rest period.");
  }
}

export async function DELETE(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid rest-day ID.", 400);

  try {
    const settings = await withTransientDbRetry(() =>
      ensureUserSettings(prisma, userId)
    );
    const todayKey = getTodayDateKey(settings.timezone);

    await runDbTransaction(async (tx) => {
      const existing = await tx.restDay.findFirst({ where: { id, userId } });
      if (!existing) {
        throw new AppHttpError("Rest period not found.", 404);
      }

      const startKey = utcDateToDateKey(existing.startDate);
      const endKey = utcDateToDateKey(existing.endDate);

      if (endKey < todayKey) {
        throw new AppHttpError(
          "Completed past rest periods cannot be deleted.",
          400
        );
      }

      await tx.restDay.delete({ where: { id } });

      if (startKey <= todayKey && endKey >= todayKey) {
        await syncDailyActivityForDate(tx, userId, todayKey, settings);
      }
    });

    const [restDays, activities] = await withTransientDbRetry(() =>
      Promise.all([getAllRestDays(prisma, userId), getAllActivities(prisma, userId)])
    );

    revalidatePath("/", "layout");
    return NextResponse.json({ deletedId: id, restDays, activities });
  } catch (err) {
    return handleApiError(err, "Failed to cancel rest period.");
  }
}
