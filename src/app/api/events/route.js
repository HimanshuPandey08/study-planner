import { NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import {
  EVENT_CATEGORIES,
  EVENT_CATEGORY_META,
  EVENT_STATUS,
} from "@/lib/constants";
import {
  getTodayDateKey,
  isValidDateKey,
  parseDateKeyToUtcDate,
} from "@/lib/date-utils";
import { validateEventInput } from "@/lib/event-utils";
import {
  handleApiError,
  isValidId,
  jsonError,
  parseJsonBody,
} from "@/lib/server/api-helpers";
import {
  ensureUserSettings,
  serializeEvent,
  withTransientDbRetry,
} from "@/lib/server/study-service";

export async function GET(request) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const category = searchParams.get("category");
  const status = searchParams.get("status");
  const subjectId = searchParams.get("subjectId");
  const search = searchParams.get("search")?.trim();

  const where = { userId };

  if (from && !isValidDateKey(from)) {
    return jsonError("Invalid from date parameter.", 400);
  }
  if (to && !isValidDateKey(to)) {
    return jsonError("Invalid to date parameter.", 400);
  }
  if (from && to && to < from) {
    return jsonError("End date range cannot precede start date.", 400);
  }
  if (from && to) {
    where.startDate = { lte: parseDateKeyToUtcDate(to) };
    where.endDate = { gte: parseDateKeyToUtcDate(from) };
  } else if (from) {
    where.endDate = { gte: parseDateKeyToUtcDate(from) };
  } else if (to) {
    where.startDate = { lte: parseDateKeyToUtcDate(to) };
  }

  if (category && category !== "ALL") {
    if (!EVENT_CATEGORIES[category]) {
      return jsonError("Invalid event category filter.", 400);
    }
    where.category = category;
  }

  if (subjectId === "UNASSIGNED") {
    where.subjectId = null;
  } else if (subjectId && subjectId !== "ALL") {
    if (!isValidId(subjectId)) {
      return jsonError("Invalid subjectId filter.", 400);
    }
    where.subjectId = subjectId;
  }

  if (status && status !== "ALL") {
    if (
      status !== EVENT_STATUS.PENDING &&
      status !== EVENT_STATUS.COMPLETED &&
      status !== "OVERDUE"
    ) {
      return jsonError("Invalid event status filter.", 400);
    }

    if (status === "OVERDUE") {
      const settings = await withTransientDbRetry(() =>
        ensureUserSettings(prisma, userId)
      );
      const todayKey = getTodayDateKey(settings.timezone);
      const todayDate = parseDateKeyToUtcDate(todayKey);
      const overdueCategories = Object.values(EVENT_CATEGORY_META)
        .filter((c) => c.supportsOverdue)
        .map((c) => c.value);

      where.category =
        category && category !== "ALL"
          ? overdueCategories.includes(category)
            ? category
            : { in: [] }
          : { in: overdueCategories };
      where.endDate = where.endDate
        ? { ...where.endDate, lt: todayDate }
        : { lt: todayDate };
      where.OR = [{ status: EVENT_STATUS.PENDING }, { status: null }];
    } else {
      where.status = status;
    }
  }

  if (search) {
    const matchingCategories = Object.values(EVENT_CATEGORY_META)
      .filter((c) => c.label.toLowerCase().includes(search.toLowerCase()))
      .map((c) => c.value);

    const searchOr = [
      { title: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
      ...(matchingCategories.length > 0
        ? [{ category: { in: matchingCategories } }]
        : []),
    ];

    where.AND = [...(where.AND || []), { OR: searchOr }];
  }

  try {
    const events = await withTransientDbRetry(() =>
      prisma.event.findMany({
        where,
        orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
      })
    );
    return NextResponse.json(
      { events: events.map(serializeEvent) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, "Failed to load calendar events.", "GET /api/events");
  }
}

export async function POST(request) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { data: body, error } = await parseJsonBody(request);
  if (error) return jsonError(error, 400);

  try {
    const subjects = await withTransientDbRetry(() =>
      prisma.subject.findMany({
        where: { userId },
        select: { id: true },
      })
    );

    const normalizedInput = {
      ...body,
      subjectId: body.subjectId || null,
    };

    const validation = validateEventInput(normalizedInput, subjects);
    if (!validation.isValid) {
      return jsonError("Invalid calendar event input.", 400, validation.errors);
    }

    const { normalized } = validation;
    const categoryMeta = EVENT_CATEGORY_META[normalized.category];

    // Actionable events start as PENDING; informational events remain untracked (null) unless marked
    let initialStatus = categoryMeta?.actionable ? EVENT_STATUS.PENDING : null;
    if (body.status !== undefined) {
      if (
        body.status !== null &&
        body.status !== EVENT_STATUS.PENDING &&
        body.status !== EVENT_STATUS.COMPLETED
      ) {
        return jsonError("Invalid event status.", 400);
      }
      initialStatus = body.status;
    }

    const created = await prisma.event.create({
      data: {
        userId,
        title: normalized.title,
        description: normalized.description,
        category: normalized.category,
        startDate: parseDateKeyToUtcDate(normalized.startDate),
        endDate: parseDateKeyToUtcDate(normalized.endDate),
        isAllDay: normalized.isAllDay,
        startTime: normalized.startTime,
        endTime: normalized.endTime,
        status: initialStatus,
        completedAt:
          initialStatus === EVENT_STATUS.COMPLETED ? new Date() : null,
        subjectId: normalized.subjectId,
      },
    });

    revalidatePath("/", "layout");
    return NextResponse.json(
      { event: serializeEvent(created) },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err, "Failed to create calendar event.", "POST /api/events");
  }
}
