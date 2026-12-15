import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import { getTodayDateKey, parseDateKeyToUtcDate } from "@/lib/date-utils";
import { validateRestDayInput } from "@/lib/rest-day-utils";
import {
  handleApiError,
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

export async function GET(request) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    const restDays = await withTransientDbRetry(() =>
      getAllRestDays(prisma, userId)
    );
    return NextResponse.json(
      { restDays },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, "Failed to load rest days.");
  }
}

export async function POST(request) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const settings = await withTransientDbRetry(() =>
      ensureUserSettings(prisma, userId)
    );
    const todayKey = getTodayDateKey(settings.timezone);

    const created = await runDbTransaction(async (tx) => {
      const existingAll = (
        await tx.restDay.findMany({
          where: { userId },
          orderBy: { startDate: "asc" },
        })
      ).map(serializeRestDay);

      const validation = validateRestDayInput(body, todayKey, {
        allRestDays: existingAll,
      });

      if (!validation.isValid) {
        const message =
          validation.errors.overlap ||
          validation.errors.startDate ||
          validation.errors.endDate ||
          validation.errors.reason ||
          "Invalid rest period.";
        throw new AppHttpError(
          message,
          validation.errors.overlap ? 409 : 400,
          validation.errors
        );
      }

      const row = await tx.restDay.create({
        data: {
          userId,
          startDate: parseDateKeyToUtcDate(validation.normalized.startDate),
          endDate: parseDateKeyToUtcDate(validation.normalized.endDate),
          reason: validation.normalized.reason,
        },
      });

      if (
        validation.normalized.startDate <= todayKey &&
        validation.normalized.endDate >= todayKey
      ) {
        await syncDailyActivityForDate(tx, userId, todayKey, settings);
      }

      return serializeRestDay(row);
    });

    const [restDays, activities] = await withTransientDbRetry(() =>
      Promise.all([getAllRestDays(prisma, userId), getAllActivities(prisma, userId)])
    );

    revalidatePath("/", "layout");
    return NextResponse.json(
      { restDay: created, restDays, activities },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err, "Failed to schedule rest period.");
  }
}
