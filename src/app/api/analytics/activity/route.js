import { NextResponse } from "next/server";
import { connection } from "next/server";
import { requireApiSession } from "@/lib/auth-server";
import { buildActivityHeatmap } from "@/lib/analytics-utils";
import { handleApiError } from "@/lib/server/api-helpers";
import { getBootstrapData } from "@/lib/server/study-service";

export async function GET(request) {
  await connection();
  const { session, userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    const { tasks, settings, activities, restDays, todayKey } =
      await getBootstrapData(userId, session.user);
    const heatmap = buildActivityHeatmap({
      tasks,
      todayKey,
      dailyTarget: settings.dailyTarget,
      timezone: settings.timezone,
      startOfWeek: settings.startOfWeek,
      activities,
      restDays,
    });

    return NextResponse.json(
      {
        todayKey,
        activities,
        restDays,
        heatmap,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, "Failed to load daily activity records.");
  }
}
