import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import { validateSubjectInput } from "@/lib/task-utils";
import {
  handleApiError,
  isValidId,
  jsonError,
  parseJsonBody,
} from "@/lib/server/api-helpers";
import {
  AppHttpError,
  runDbTransaction,
  serializeSubject,
  withTransientDbRetry,
} from "@/lib/server/study-service";

export async function GET(request, context) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid subject ID.", 400);

  try {
    const subject = await withTransientDbRetry(() =>
      prisma.subject.findFirst({
        where: { id, userId },
        include: { _count: { select: { tasks: true } } },
      })
    );
    if (!subject) return jsonError("Subject not found.", 404);
    return NextResponse.json(
      { subject: serializeSubject(subject) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, "Failed to load subject.");
  }
}

export async function PATCH(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid subject ID.", 400);

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const existingAll = await withTransientDbRetry(() =>
      prisma.subject.findMany({
        where: { userId },
        select: { id: true, name: true, description: true, color: true, icon: true },
      })
    );
    const target = existingAll.find((s) => s.id === id);
    if (!target) return jsonError("Subject not found.", 404);

    const candidate = {
      name: body.name !== undefined ? body.name : target.name,
      description:
        body.description !== undefined ? body.description : target.description,
      color: body.color !== undefined ? body.color : target.color,
    };

    const validation = validateSubjectInput(candidate, existingAll, id);
    if (!validation.isValid) {
      return jsonError("Invalid subject input.", 400, validation.errors);
    }

    const icon =
      body.icon === undefined
        ? target.icon
        : typeof body.icon === "string" && body.icon.trim()
        ? body.icon.trim().slice(0, 40)
        : null;

    const updated = await prisma.subject.update({
      where: { id },
      data: {
        name: candidate.name.trim(),
        description:
          typeof candidate.description === "string" &&
          candidate.description.trim()
            ? candidate.description.trim()
            : null,
        color: candidate.color.trim(),
        icon,
      },
    });

    revalidatePath("/", "layout");
    return NextResponse.json({ subject: serializeSubject(updated) });
  } catch (err) {
    return handleApiError(err, "Failed to update subject.");
  }
}

export async function DELETE(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid subject ID.", 400);

  const url = new URL(request.url);
  let reassignToSubjectId = url.searchParams.get("reassignToSubjectId");
  let mode = url.searchParams.get("mode");

  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const raw = await request.text();
    if (raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return jsonError("Invalid JSON payload.", 400);
        }
        if (parsed.reassignToSubjectId !== undefined) {
          reassignToSubjectId = parsed.reassignToSubjectId;
        }
        if (parsed.mode !== undefined) {
          mode = parsed.mode;
        }
      } catch {
        return jsonError("Malformed JSON request body.", 400);
      }
    }
  }

  try {
    const result = await runDbTransaction(async (tx) => {
      const subject = await tx.subject.findFirst({ where: { id, userId } });
      if (!subject) {
        throw new AppHttpError("Subject not found.", 404);
      }

      const taskCount = await tx.task.count({
        where: { subjectId: id, userId },
      });
      let finalReassignId = null;

      if (taskCount > 0 && reassignToSubjectId) {
        if (!isValidId(reassignToSubjectId) || reassignToSubjectId === id) {
          throw new AppHttpError("Invalid reassignment target subject.", 400);
        }
        const target = await tx.subject.findFirst({
          where: { id: reassignToSubjectId, userId },
        });
        if (!target) {
          throw new AppHttpError("Target subject not found.", 404);
        }
        await tx.task.updateMany({
          where: { subjectId: id, userId },
          data: { subjectId: reassignToSubjectId },
        });
        finalReassignId = reassignToSubjectId;
      } else if (taskCount > 0 && mode !== "unassign") {
        throw new AppHttpError(
          "Subject has associated tasks. Choose to reassign them or explicitly unassign them.",
          400
        );
      }

      await tx.subject.delete({ where: { id } });
      return {
        deletedId: id,
        reassignedToSubjectId: finalReassignId,
        affectedTaskCount: taskCount,
      };
    });

    revalidatePath("/", "layout");
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err, "Failed to delete subject.");
  }
}
