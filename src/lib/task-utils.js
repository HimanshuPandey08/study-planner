import { PRIORITY_META, TASK_STATUS } from "./constants.js";
import { isValidDateKey } from "./date-utils.js";

export function validateTaskInput(input, subjects = []) {
  const errors = {};

  if (!input.title || !input.title.trim()) {
    errors.title = "Task title is required.";
  } else if (input.title.trim().length > 140) {
    errors.title = "Task title must be 140 characters or fewer.";
  }

  const subjectExists = subjects.some((s) => s.id === input.subjectId);
  if (!input.subjectId || !subjectExists) {
    errors.subjectId = "Please select a valid subject.";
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
  } else if (mins <= 0) {
    errors.estimatedMinutes = "Duration must be greater than 0 minutes.";
  } else if (mins > 1440) {
    errors.estimatedMinutes = "Duration cannot exceed 1440 minutes (24 hours).";
  }

  if (
    input.actualMinutes !== undefined &&
    input.actualMinutes !== null &&
    input.actualMinutes !== ""
  ) {
    const actual = Number(input.actualMinutes);
    if (Number.isNaN(actual) || actual < 0) {
      errors.actualMinutes = "Actual duration cannot be negative.";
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

export function validateSubjectInput(input, existingSubjects = [], editingId = null) {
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

  if (!input.color) {
    errors.color = "Please select a color.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function filterTasks(tasks, filters = {}) {
  const { status = "ALL", subjectId = "ALL", priority = "ALL", search = "" } =
    filters;
  const query = search.trim().toLowerCase();

  return tasks.filter((task) => {
    if (status !== "ALL" && task.status !== status) return false;
    if (subjectId !== "ALL" && task.subjectId !== subjectId) return false;
    if (priority !== "ALL" && task.priority !== priority) return false;
    if (query) {
      const hay = `${task.title} ${task.description || ""} ${task.notes || ""}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

export function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    // Pending tasks before completed tasks
    if (a.status !== b.status) {
      return a.status === TASK_STATUS.PENDING ? -1 : 1;
    }
    // Higher priority first
    const rankA = PRIORITY_META[a.priority]?.rank ?? 9;
    const rankB = PRIORITY_META[b.priority]?.rank ?? 9;
    if (rankA !== rankB) return rankA - rankB;

    // Earlier scheduled date first
    if (a.scheduledDate !== b.scheduledDate) {
      return a.scheduledDate.localeCompare(b.scheduledDate);
    }

    return a.id.localeCompare(b.id);
  });
}

export function groupTasksByScheduledDate(tasks) {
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
    map.set(key, sortTasks(list));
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
    totalToday > 0 ? Math.round((completedTodayScheduled / totalToday) * 100) : 0;

  const upcomingTasks = sortTasks(
    tasks.filter(
      (task) =>
        task.scheduledDate > todayKey && task.status === TASK_STATUS.PENDING
    )
  ).sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));

  return {
    todayTasks,
    totalToday,
    completedTodayScheduled,
    remainingToday,
    completionRate,
    upcomingTasks,
  };
}
