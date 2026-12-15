import { NextResponse } from "next/server";
import { connection } from "next/server";
import { requireApiSession } from "@/lib/auth-server";
import { ANALYTICS_RANGES } from "@/lib/constants";
import { computeAnalyticsData } from "@/lib/analytics-utils";
import { calculateStreakMetrics } from "@/lib/streak-utils";
import { handleApiError, jsonError } from "@/lib/server/api-helpers";
import { getBootstrapData } from "@/lib/server/study-service";

const VALID_RANGES = new Set(ANALYTICS_RANGES.map((r) => r.value));

export async function GET(request) {
  await connection();
  const { session, userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { searchParams } = new URL(request.url);
  const range = searchParams.get("range") || "30d";

  if (!VALID_RANGES.has(range)) {
    return jsonError("Invalid analytics range parameter.", 400);
  }

  try {
    const { subjects, tasks, settings, activities, restDays, todayKey } =
      await getBootstrapData(userId, session.user);

    const streakMetrics = calculateStreakMetrics(
      tasks,
      todayKey,
      settings.dailyTarget,
      settings.timezone,
      activities,
      restDays
    );

    const analytics = computeAnalyticsData({
      tasks,
      subjects,
      todayKey,
      range,
      dailyTarget: settings.dailyTarget,
      timezone: settings.timezone,
      startOfWeek: settings.startOfWeek,
      activities,
      restDays,
    });

    return NextResponse.json(
      {
        todayKey,
        range,
        streakMetrics: {
          dailyTarget: streakMetrics.dailyTarget,
          currentStreak: streakMetrics.currentStreak,
          longestStreak: streakMetrics.longestStreak,
          totalProductiveDays: streakMetrics.totalProductiveDays,
          completedToday: streakMetrics.completedToday,
          remainingForGoal: streakMetrics.remainingForGoal,
          goalMet: streakMetrics.goalMet,
          goalProgressPercent: streakMetrics.goalProgressPercent,
          isTodayProductive: streakMetrics.isTodayProductive,
          isTodayRestDay: streakMetrics.isTodayRestDay,
          todayRestInfo: streakMetrics.todayRestInfo,
        },
        analytics,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, "Failed to compute analytics summary.");
  }
}
