import {
  PRIORITIES,
  QUICK_TASK_CATEGORIES,
  QUICK_TASK_CATEGORY_META,
  QUICK_TASK_PRIORITY_META,
  QUICK_TASK_STATUS,
} from "./constants.js";
import { isValidDateKey } from "./date-utils.js";

export const MAX_QUICK_TASK_TITLE_LENGTH = 120;
export const MAX_QUICK_TASK_DESCRIPTION_LENGTH = 500;

export function getQuickTaskCategoryMeta(category) {
  return (
    QUICK_TASK_CATEGORY_META[category] || QUICK_TASK_CATEGORY_META.PERSONAL
  );
}

export function getQuickTaskPriorityMeta(priority) {
  return (
    QUICK_TASK_PRIORITY_META[priority] || QUICK_TASK_PRIORITY_META.MEDIUM
  );
}

export function isQuickTaskOverdue(quickTask, todayKey) {
  return Boolean(
    todayKey &&
      quickTask &&
      quickTask.status !== QUICK_TASK_STATUS.COMPLETED &&
      quickTask.dueDate &&
      quickTask.dueDate < todayKey
  );
}

export function isQuickTaskDueToday(quickTask, todayKey) {
  return Boolean(
    todayKey &&
      quickTask &&
      quickTask.status !== QUICK_TASK_STATUS.COMPLETED &&
      quickTask.dueDate &&
      quickTask.dueDate === todayKey
  );
}

export function isQuickTaskUpcoming(quickTask, todayKey) {
  return Boolean(
    todayKey &&
      quickTask &&
      quickTask.status !== QUICK_TASK_STATUS.COMPLETED &&
      quickTask.dueDate &&
      quickTask.dueDate > todayKey
  );
}

/**
 * Bucket rank for pending quick tasks:
 * 0 = Overdue, 1 = Due Today, 2 = Upcoming, 3 = Unscheduled fallback
 */
export function getQuickTaskBucketRank(quickTask, todayKey) {
  if (!quickTask?.dueDate || !todayKey) return 3;
  if (quickTask.dueDate < todayKey) return 0;
  if (quickTask.dueDate === todayKey) return 1;
  return 2;
}

export function validateQuickTaskInput(input) {
  const errors = {};

  const title = typeof input?.title === "string" ? input.title.trim() : "";
  if (!title) {
    errors.title = "Quick task title is required.";
  } else if (title.length > MAX_QUICK_TASK_TITLE_LENGTH) {
    errors.title = `Title must be ${MAX_QUICK_TASK_TITLE_LENGTH} characters or fewer.`;
  }

  const description =
    typeof input?.description === "string" ? input.description.trim() : "";
  if (description.length > MAX_QUICK_TASK_DESCRIPTION_LENGTH) {
    errors.description = `Description must be ${MAX_QUICK_TASK_DESCRIPTION_LENGTH} characters or fewer.`;
  }

  const rawDue =
    typeof input?.dueDate === "string"
      ? input.dueDate.trim()
      : input?.dueDate !== undefined && input?.dueDate !== null
      ? String(input.dueDate).trim()
      : "";

  let dueDate = null;
  if (!rawDue) {
    errors.dueDate = "Due date is required.";
  } else if (!isValidDateKey(rawDue)) {
    errors.dueDate = "Please select a valid due date.";
  } else {
    dueDate = rawDue;
  }

  const priority =
    input?.priority === undefined || input?.priority === ""
      ? PRIORITIES.MEDIUM
      : input.priority;
  if (!QUICK_TASK_PRIORITY_META[priority]) {
    errors.priority = "Please select a valid priority.";
  }

  const category =
    input?.category === undefined || input?.category === ""
      ? QUICK_TASK_CATEGORIES.PERSONAL
      : input.category;
  if (!QUICK_TASK_CATEGORY_META[category]) {
    errors.category = "Please select a valid category.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      title,
      description: description || null,
      dueDate,
      priority: QUICK_TASK_PRIORITY_META[priority]
        ? priority
        : PRIORITIES.MEDIUM,
      category: QUICK_TASK_CATEGORY_META[category]
        ? category
        : QUICK_TASK_CATEGORIES.PERSONAL,
    },
  };
}

export function sortQuickTasks(quickTasks = [], todayKey = null) {
  return [...quickTasks].sort((a, b) => {
    const aDone = a.status === QUICK_TASK_STATUS.COMPLETED;
    const bDone = b.status === QUICK_TASK_STATUS.COMPLETED;

    if (aDone !== bDone) {
      return aDone ? 1 : -1;
    }

    if (aDone && bDone) {
      const timeA = a.completedAt || a.updatedAt || "";
      const timeB = b.completedAt || b.updatedAt || "";
      if (timeA !== timeB) return timeB.localeCompare(timeA);
      if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
        return b.dueDate.localeCompare(a.dueDate);
      }
      return (a.title || "").localeCompare(b.title || "", undefined, {
        sensitivity: "base",
      });
    }

    const bucketA = getQuickTaskBucketRank(a, todayKey);
    const bucketB = getQuickTaskBucketRank(b, todayKey);
    if (bucketA !== bucketB) return bucketA - bucketB;

    if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
      return a.dueDate.localeCompare(b.dueDate);
    }

    const prioA = QUICK_TASK_PRIORITY_META[a.priority]?.rank ?? 9;
    const prioB = QUICK_TASK_PRIORITY_META[b.priority]?.rank ?? 9;
    if (prioA !== prioB) return prioA - prioB;

    const createdA = a.createdAt || "";
    const createdB = b.createdAt || "";
    if (createdA !== createdB) return createdB.localeCompare(createdA);

    return (a.title || "").localeCompare(b.title || "", undefined, {
      sensitivity: "base",
    });
  });
}

export function filterQuickTasks(quickTasks = [], filters = {}, todayKey = null) {
  const {
    status = "ALL",
    category = "ALL",
    priority = "ALL",
    search = "",
  } = filters;
  const query = search.trim().toLowerCase();

  return quickTasks.filter((item) => {
    if (status === "OVERDUE") {
      if (!isQuickTaskOverdue(item, todayKey)) return false;
    } else if (status === "TODAY") {
      if (!isQuickTaskDueToday(item, todayKey)) return false;
    } else if (status === "UPCOMING") {
      if (!isQuickTaskUpcoming(item, todayKey)) return false;
    } else if (status === QUICK_TASK_STATUS.PENDING) {
      if (item.status !== QUICK_TASK_STATUS.PENDING) return false;
    } else if (status === QUICK_TASK_STATUS.COMPLETED) {
      if (item.status !== QUICK_TASK_STATUS.COMPLETED) return false;
    }

    if (category !== "ALL" && item.category !== category) {
      return false;
    }

    if (priority !== "ALL" && item.priority !== priority) {
      return false;
    }

    if (query) {
      const catLabel = getQuickTaskCategoryMeta(item.category).label;
      const hay = `${item.title || ""} ${item.description || ""} ${catLabel}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    return true;
  });
}

export function getQuickTaskCounts(quickTasks = [], todayKey = null) {
  let pending = 0;
  let overdue = 0;
  let dueToday = 0;
  let upcoming = 0;
  let completed = 0;

  for (const item of quickTasks) {
    if (item.status === QUICK_TASK_STATUS.COMPLETED) {
      completed += 1;
    } else {
      pending += 1;
      if (isQuickTaskOverdue(item, todayKey)) {
        overdue += 1;
      } else if (isQuickTaskDueToday(item, todayKey)) {
        dueToday += 1;
      } else {
        upcoming += 1;
      }
    }
  }

  return {
    total: quickTasks.length,
    pending,
    overdue,
    dueToday,
    upcoming,
    completed,
  };
}

export function getDashboardQuickTasks(
  quickTasks = [],
  todayKey = null,
  limit = 5
) {
  if (!Array.isArray(quickTasks)) {
    return { pendingCount: 0, overdueCount: 0, items: [] };
  }
  const pending = quickTasks.filter(
    (item) => item.status === QUICK_TASK_STATUS.PENDING
  );
  const overdueCount = pending.filter((item) =>
    isQuickTaskOverdue(item, todayKey)
  ).length;
  const sorted = sortQuickTasks(pending, todayKey);
  return {
    pendingCount: pending.length,
    overdueCount,
    items: sorted.slice(0, limit),
  };
}

export function groupQuickTasksByDate(quickTasks = [], todayKey = null) {
  const map = new Map();
  if (!Array.isArray(quickTasks)) return map;

  for (const item of quickTasks) {
    if (!item || !isValidDateKey(item.dueDate)) continue;
    const bucket = map.get(item.dueDate);
    if (bucket) {
      bucket.push(item);
    } else {
      map.set(item.dueDate, [item]);
    }
  }

  for (const [dateKey, list] of map.entries()) {
    map.set(dateKey, sortQuickTasks(list, todayKey));
  }

  return map;
}
