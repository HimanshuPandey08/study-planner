import { NextResponse } from "next/server";
import { connection } from "next/server";
import { handleApiError } from "@/lib/server/api-helpers";
import { getBootstrapData } from "@/lib/server/study-service";

export async function GET() {
  await connection();
  try {
    const data = await getBootstrapData();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return handleApiError(error, "Unable to load study planner data.");
  }
}
