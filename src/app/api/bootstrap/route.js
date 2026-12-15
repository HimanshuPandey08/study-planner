import { NextResponse } from "next/server";
import { connection } from "next/server";
import { requireApiSession } from "@/lib/auth-server";
import { handleApiError } from "@/lib/server/api-helpers";
import { getBootstrapData } from "@/lib/server/study-service";

export async function GET(request) {
  await connection();
  const { session, userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    const data = await getBootstrapData(userId, session.user);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return handleApiError(error, "Unable to load study planner data.");
  }
}
