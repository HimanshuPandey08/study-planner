import { NextResponse } from "next/server";
import { connection } from "next/server";
import { buildActivityHeatmap } from "@/lib/analytics-utils";
import { handleApiError } from "@/lib/server/api-helpers";
import { getBootstrapData } from "@/lib/server/study-service";

export async function GET() {
  await connection();
  try {
    const { tasks, settings, activities, todayKey } = await getBootstrapData();
    const heatmap = buildActivityHeatmap({
      tasks,
      todayKey,
      dailyTarget: settings.dailyTarget,
      timezone: settings.timezone,
      startOfWeek: settings.startOfWeek,
      activities,
    });

    return NextResponse.json(
      {
        todayKey,
        activities,
        heatmap,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, "Failed to load daily activity records.");
  }
}
