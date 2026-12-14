import { PRIORITY_META, TASK_STATUS } from "./constants.js";
import { isValidDateKey } from "./date-utils.js";

export function isTaskOverdue(task, todayKey) {
  return Boolean(
    todayKey &&
      task.status === TASK_STATUS.PENDING &&
      task.scheduledDate &&
      task.scheduledDate < todayKey
  );
}

export function validateTaskInput(input, subjects = [], options = {}) {
  const { allowUnassigned = true } = options;
  const errors = {};

  if (!input.title || !input.title.trim()) {
    errors.title = "Task title is required.";
  } else if (input.title.trim().length > 140) {
    errors.title = "Task title must be 140 characters or fewer.";
  }

  const hasSubject = Boolean(input.subjectId);
  if (hasSubject) {
    const subjectExists = subjects.some((s) => s.id === input.subjectId);
    if (!subjectExists) {
      errors.subjectId = "Please select a valid subject.";
    }
  } else if (!allowUnassigned) {
    errors.subjectId = "Please select a subject.";
  }

  if (!isValidDateKey(input.scheduledDate)) {
    errors.scheduledDate = "Please select a valid scheduled date.";
  }

  const mins = Number(input.estimatedMinutes);
  if (
    input.estimatedMinutes === "" ||
    input.estimatedMinutes === null ||
    input.estimatedMinutes === undefined ||
    Number.isNaN(mins)
  ) {
    errors.estimatedMinutes = "Estimated duration is required.";
  } else if (!Number.isInteger(mins) || mins <= 0) {
    errors.estimatedMinutes = "Duration must be a positive whole number of minutes.";
  } else if (mins > 1440) {
    errors.estimatedMinutes = "Duration cannot exceed 1440 minutes (24 hours).";
  }

  if (
    input.actualMinutes !== undefined &&
    input.actualMinutes !== null &&
    input.actualMinutes !== ""
  ) {
    const actual = Number(input.actualMinutes);
    if (Number.isNaN(actual) || !Number.isInteger(actual) || actual < 0) {
      errors.actualMinutes = "Actual duration must be 0 or greater.";
    } else if (actual > 1440) {
      errors.actualMinutes = "Actual duration cannot exceed 1440 minutes.";
    }
  }

  if (!PRIORITY_META[input.priority]) {
    errors.priority = "Please select a valid priority.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateSubjectInput(
  input,
  existingSubjects = [],
  editingId = null
) {
  const errors = {};
  const trimmedName = (input.name || "").trim();

  if (!trimmedName) {
    errors.name = "Subject name is required.";
  } else if (trimmedName.length > 60) {
    errors.name = "Subject name must be 60 characters or fewer.";
  } else {
    const duplicate = existingSubjects.some(
      (s) =>
        s.id !== editingId &&
        s.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      errors.name = "A subject with this name already exists.";
    }
  }

  if (!input.color || !/^#[0-9a-fA-F]{6}$/.test(input.color.trim())) {
    errors.color = "Please select a valid hex color.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function filterTasks(tasks, filters = {}, todayKey = null) {
  const {
    status = "ALL",
    subjectId = "ALL",
    priority = "ALL",
    search = "",
  } = filters;
  const query = search.trim().toLowerCase();

  return tasks.filter((task) => {
    if (status === "OVERDUE") {
      if (!isTaskOverdue(task, todayKey)) return false;
    } else if (status !== "ALL" && task.status !== status) {
      return false;
    }

    if (subjectId === "UNASSIGNED") {
      if (task.subjectId) return false;
    } else if (subjectId !== "ALL" && task.subjectId !== subjectId) {
      return false;
    }

    if (priority !== "ALL" && task.priority !== priority) return false;

    if (query) {
      const hay = `${task.title} ${task.description || ""} ${
        task.notes || ""
      }`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

export const TASK_SORT_OPTIONS = [
  { value: "default", label: "Recommended" },
  { value: "date", label: "Scheduled Date (Earliest)" },
  { value: "priority", label: "Priority (High to Low)" },
  { value: "duration-desc", label: "Duration (Longest)" },
  { value: "duration-asc", label: "Duration (Shortest)" },
  { value: "created", label: "Created (Newest)" },
  { value: "title", label: "Title (A-Z)" },
];

export function sortTasks(tasks, sortBy = "default") {
  return [...tasks].sort((a, b) => {
    if (sortBy === "default" && a.status !== b.status) {
      return a.status === TASK_STATUS.PENDING ? -1 : 1;
    }

    if (sortBy === "date") {
      if (a.scheduledDate !== b.scheduledDate) {
        return a.scheduledDate.localeCompare(b.scheduledDate);
      }
    } else if (sortBy === "duration-desc") {
      const diff =
        (Number(b.estimatedMinutes) || 0) - (Number(a.estimatedMinutes) || 0);
      if (diff !== 0) return diff;
    } else if (sortBy === "duration-asc") {
      const diff =
        (Number(a.estimatedMinutes) || 0) - (Number(b.estimatedMinutes) || 0);
      if (diff !== 0) return diff;
    } else if (sortBy === "created") {
      const timeA = a.createdAt || "";
      const timeB = b.createdAt || "";
      if (timeA !== timeB) return timeB.localeCompare(timeA);
    } else if (sortBy === "title") {
      const cmp = (a.title || "").localeCompare(b.title || "", undefined, {
        sensitivity: "base",
      });
      if (cmp !== 0) return cmp;
    }

    // Priority tie-breaker (HIGH -> MEDIUM -> LOW)
    const rankA = PRIORITY_META[a.priority]?.rank ?? 9;
    const rankB = PRIORITY_META[b.priority]?.rank ?? 9;
    if (rankA !== rankB) return rankA - rankB;

    // Earliest scheduled date tie-breaker
    if (a.scheduledDate !== b.scheduledDate) {
      return a.scheduledDate.localeCompare(b.scheduledDate);
    }

    return a.id.localeCompare(b.id);
  });
}

export function groupTasksByScheduledDate(tasks, sortBy = "default") {
  const map = new Map();
  for (const task of tasks) {
    const existing = map.get(task.scheduledDate);
    if (existing) {
      existing.push(task);
    } else {
      map.set(task.scheduledDate, [task]);
    }
  }
  for (const [key, list] of map.entries()) {
    map.set(key, sortTasks(list, sortBy));
  }
  return map;
}

export function getDashboardStats(tasks, todayKey) {
  const todayTasks = sortTasks(
    tasks.filter((task) => task.scheduledDate === todayKey)
  );
  const totalToday = todayTasks.length;
  const completedTodayScheduled = todayTasks.filter(
    (task) => task.status === TASK_STATUS.COMPLETED
  ).length;
  const remainingToday = totalToday - completedTodayScheduled;
  const completionRate =
    totalToday > 0
      ? Math.round((completedTodayScheduled / totalToday) * 100)
      : 0;

  const upcomingTasks = sortTasks(
    tasks.filter(
      (task) =>
        task.scheduledDate > todayKey && task.status === TASK_STATUS.PENDING
    )
  ).sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));

  const overdueCount = tasks.filter((task) =>
    isTaskOverdue(task, todayKey)
  ).length;

  return {
    todayTasks,
    totalToday,
    completedTodayScheduled,
    remainingToday,
    completionRate,
    upcomingTasks,
    overdueCount,
  };
}
