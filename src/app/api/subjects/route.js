import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import { validateSubjectInput } from "@/lib/task-utils";
import {
  handleApiError,
  jsonError,
  parseJsonBody,
} from "@/lib/server/api-helpers";
import {
  serializeSubject,
  withTransientDbRetry,
} from "@/lib/server/study-service";

export async function GET(request) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    const subjects = await withTransientDbRetry(() =>
      prisma.subject.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
        include: { _count: { select: { tasks: true } } },
      })
    );
    return NextResponse.json(
      { subjects: subjects.map(serializeSubject) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, "Failed to load subjects.");
  }
}

export async function POST(request) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const existing = await withTransientDbRetry(() =>
      prisma.subject.findMany({
        where: { userId },
        select: { id: true, name: true },
      })
    );
    const validation = validateSubjectInput(body, existing);
    if (!validation.isValid) {
      return jsonError("Invalid subject input.", 400, validation.errors);
    }

    const icon =
      typeof body.icon === "string" && body.icon.trim()
        ? body.icon.trim().slice(0, 40)
        : null;

    const created = await prisma.subject.create({
      data: {
        userId,
        name: body.name.trim(),
        description:
          typeof body.description === "string" && body.description.trim()
            ? body.description.trim()
            : null,
        color: body.color.trim(),
        icon,
      },
    });

    revalidatePath("/", "layout");
    return NextResponse.json(
      { subject: serializeSubject(created) },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err, "Failed to create subject.");
  }
}
