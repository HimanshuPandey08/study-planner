import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { getTodayDateKey } from "@/lib/date-utils";
import {
  handleApiError,
  jsonError,
  parseJsonBody,
} from "@/lib/server/api-helpers";
import {
  ensureUserSettings,
  getAllActivities,
  resyncAllDailyActivities,
  runDbTransaction,
  serializeSettings,
  syncDailyActivityForDate,
  validateSettingsPatch,
  withTransientDbRetry,
} from "@/lib/server/study-service";

export async function GET() {
  await connection();
  try {
    const settings = await withTransientDbRetry(() =>
      ensureUserSettings(prisma)
    );
    return NextResponse.json(
      { settings: serializeSettings(settings) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, "Failed to load user settings.");
  }
}

export async function PATCH(request) {
  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  const validation = validateSettingsPatch(body);
  if (!validation.isValid) {
    return jsonError("Invalid settings input.", 400, validation.errors);
  }

  try {
    const updatedSettings = await runDbTransaction(async (tx) => {
      const current = await ensureUserSettings(tx);

      const updated = await tx.userSettings.update({
        where: { id: "default" },
        data: validation.data,
      });

      const timezoneChanged =
        validation.data.timezone !== undefined &&
        validation.data.timezone !== current.timezone;
      const targetChanged =
        validation.data.dailyTarget !== undefined &&
        validation.data.dailyTarget !== current.dailyTarget;

      if (timezoneChanged) {
        await resyncAllDailyActivities(tx, updated);
      } else if (targetChanged) {
        // Update today's snapshot only; historical DailyActivity rows retain their target snapshot
        const todayKey = getTodayDateKey(updated.timezone);
        await syncDailyActivityForDate(tx, todayKey, updated, {
          forceTargetUpdate: true,
        });
      }

      return serializeSettings(updated);
    });

    const activities = await withTransientDbRetry(() =>
      getAllActivities(prisma)
    );
    revalidatePath("/", "layout");
    return NextResponse.json({ settings: updatedSettings, activities });
  } catch (err) {
    return handleApiError(err, "Failed to update settings.");
  }
}
