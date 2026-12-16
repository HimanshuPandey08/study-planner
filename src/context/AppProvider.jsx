"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DEFAULT_DAILY_TARGET,
  DEFAULT_TIMEZONE,
  EVENT_STATUS,
  QUICK_TASK_STATUS,
  TASK_STATUS,
} from "@/lib/constants";
import {
  getCurrentHour,
  getTodayDateKey,
  isValidDateKey,
} from "@/lib/date-utils";
import { isEventActionable, sortEventsChronologically } from "@/lib/event-utils";
import { calculateStreakMetrics } from "@/lib/streak-utils";
import { expandRestDaysToDateMap } from "@/lib/rest-day-utils";
import { getDashboardStats } from "@/lib/task-utils";
import { useTheme } from "@/context/ThemeProvider";

const DEFAULT_SETTINGS = {
  id: "default",
  dailyTarget: DEFAULT_DAILY_TARGET,
  theme: "SYSTEM",
  timezone: DEFAULT_TIMEZONE,
  weekStartsOn: "MONDAY",
  startOfWeek: "MONDAY",
  dateFormat: "MMM D, YYYY",
};

async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const message = payload?.error || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.details = payload?.details;
    throw err;
  }

  return payload;
}

const AppContext = createContext(null);

export function AppProvider({
  children,
  initialData = null,
  initialError = null,
}) {
  const { syncThemeFromDatabase, setServerThemeSyncEnabled } = useTheme();

  const initialSettings = initialData?.settings || DEFAULT_SETTINGS;
  const initialToday =
    initialData?.todayKey || getTodayDateKey(initialSettings.timezone);

  const [user, setUser] = useState(initialData?.user || null);
  const [subjects, setSubjects] = useState(initialData?.subjects || []);
  const [tasks, setTasks] = useState(initialData?.tasks || []);
  const [events, setEvents] = useState(initialData?.events || []);
  const [quickTasks, setQuickTasks] = useState(initialData?.quickTasks || []);
  const [settings, setSettings] = useState(initialSettings);
  const [activities, setActivities] = useState(initialData?.activities || []);
  const [restDays, setRestDays] = useState(initialData?.restDays || []);
  const [todayKey, setTodayKey] = useState(initialToday);
  const [currentHour, setCurrentHour] = useState(() =>
    getCurrentHour(initialSettings.timezone)
  );
  const [selectedPlannerDate, setSelectedPlannerDateState] =
    useState(initialToday);
  const [isLoading, setIsLoading] = useState(!initialData && !initialError);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState(initialError);
  const [toasts, setToasts] = useState([]);
  const toastTimersRef = useRef(new Map());
  const pendingToggleIdsRef = useRef(new Set());
  const pendingQuickToggleIdsRef = useRef(new Set());
  const settingsSeqRef = useRef(0);
  const settingsInFlightRef = useRef(false);
  const settingsSnapshotRef = useRef(initialSettings);

  const [taskModalState, setTaskModalState] = useState({
    isOpen: false,
    editingTask: null,
    defaultDate: null,
    defaultSubjectId: null,
  });

  const [eventModalState, setEventModalState] = useState({
    isOpen: false,
    editingEvent: null,
    defaultDate: null,
    defaultSubjectId: null,
  });

  const [viewingEventId, setViewingEventId] = useState(null);
  const [viewingQuickTaskId, setViewingQuickTaskId] = useState(null);

  const [quickTaskModalState, setQuickTaskModalState] = useState({
    isOpen: false,
    editingQuickTask: null,
    defaultDate: null,
  });

  useEffect(() => {
    setServerThemeSyncEnabled(true);
    if (initialData?.settings?.theme) {
      syncThemeFromDatabase(initialData.settings.theme);
    }
    return () => {
      setServerThemeSyncEnabled(false);
    };
  }, [initialData?.settings?.theme, setServerThemeSyncEnabled, syncThemeFromDatabase]);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const timerId of timers.values()) {
        window.clearTimeout(timerId);
      }
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id) => {
    const timerId = toastTimersRef.current.get(id);
    if (timerId) {
      window.clearTimeout(timerId);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message, type = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      const timerId = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
      toastTimersRef.current.set(id, timerId);
    },
    []
  );

  const applyBootstrapPayload = useCallback(
    (data) => {
      const nextSettings = data.settings || DEFAULT_SETTINGS;
      const nextToday =
        data.todayKey || getTodayDateKey(nextSettings.timezone);

      if (data.user) {
        setUser(data.user);
      }
      setSubjects(data.subjects || []);
      setTasks(data.tasks || []);
      setEvents(data.events || []);
      setQuickTasks(data.quickTasks || []);
      setSettings(nextSettings);
      setActivities(data.activities || []);
      setRestDays(data.restDays || []);
      setTodayKey(nextToday);
      setCurrentHour(getCurrentHour(nextSettings.timezone));
      setSelectedPlannerDateState((prev) => prev || nextToday);
      if (nextSettings.theme) {
        syncThemeFromDatabase(nextSettings.theme);
      }
      setError(null);
    },
    [syncThemeFromDatabase]
  );

  const reloadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest("/api/bootstrap");
      applyBootstrapPayload(data);
      return data;
    } catch (err) {
      setError(err.message || "Unable to connect to the database.");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [applyBootstrapPayload]);

  // Fallback client load only if rendered without SSR initialData/initialError
  useEffect(() => {
    if (initialData || initialError) return undefined;
    let cancelled = false;

    apiRequest("/api/bootstrap")
      .then((data) => {
        if (!cancelled) applyBootstrapPayload(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Unable to connect to the database.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialData, initialError, applyBootstrapPayload]);

  const clearError = useCallback(() => setError(null), []);

  const openTaskModal = useCallback(
    ({ task = null, defaultDate = null, defaultSubjectId = null } = {}) => {
      setTaskModalState({
        isOpen: true,
        editingTask: task,
        defaultDate,
        defaultSubjectId,
      });
    },
    []
  );

  const closeTaskModal = useCallback(() => {
    setTaskModalState({
      isOpen: false,
      editingTask: null,
      defaultDate: null,
      defaultSubjectId: null,
    });
  }, []);

  const openEventModal = useCallback(
    ({ event = null, defaultDate = null, defaultSubjectId = null } = {}) => {
      setViewingEventId(null);
      setEventModalState({
        isOpen: true,
        editingEvent: event,
        defaultDate,
        defaultSubjectId,
      });
    },
    []
  );

  const closeEventModal = useCallback(() => {
    setEventModalState({
      isOpen: false,
      editingEvent: null,
      defaultDate: null,
      defaultSubjectId: null,
    });
  }, []);

  const openEventDetails = useCallback((eventOrId) => {
    const id = typeof eventOrId === "string" ? eventOrId : eventOrId?.id;
    if (id) {
      setViewingEventId(id);
    }
  }, []);

  const closeEventDetails = useCallback(() => {
    setViewingEventId(null);
  }, []);

  const openQuickTaskModal = useCallback(
    ({ quickTask = null, defaultDate = null } = {}) => {
      setViewingQuickTaskId(null);
      setQuickTaskModalState({
        isOpen: true,
        editingQuickTask: quickTask,
        defaultDate,
      });
    },
    []
  );

  const closeQuickTaskModal = useCallback(() => {
    setQuickTaskModalState({
      isOpen: false,
      editingQuickTask: null,
      defaultDate: null,
    });
  }, []);

  const openQuickTaskDetails = useCallback((quickTaskOrId) => {
    const id =
      typeof quickTaskOrId === "string" ? quickTaskOrId : quickTaskOrId?.id;
    if (id) {
      setViewingQuickTaskId(id);
    }
  }, []);

  const closeQuickTaskDetails = useCallback(() => {
    setViewingQuickTaskId(null);
  }, []);

  // --- Task Actions ---
  const createTask = useCallback(
    async (input) => {
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest("/api/tasks", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setTasks((prev) => [payload.task, ...prev]);
        notify("Task created and scheduled.");
        return payload.task;
      } catch (err) {
        const msg = err.message || "Failed to create task.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  const updateTask = useCallback(
    async (taskId, updates) => {
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest(`/api/tasks/${taskId}`, {
          method: "PATCH",
          body: JSON.stringify(updates),
        });
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? payload.task : t))
        );
        if (Array.isArray(payload.activities)) {
          setActivities(payload.activities);
        }
        notify("Task updated.");
        return payload.task;
      } catch (err) {
        const msg = err.message || "Failed to update task.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  const toggleTaskStatus = useCallback(
    async (taskId) => {
      if (pendingToggleIdsRef.current.has(taskId)) return null;
      const existing = tasks.find((t) => t.id === taskId);
      if (!existing) return null;

      if (existing.scheduledDate !== todayKey) {
        const msg =
          existing.scheduledDate < todayKey
            ? "Past tasks are locked and cannot be completed or reopened."
            : "Future tasks can only be completed on their scheduled date.";
        notify(msg, "error");
        return null;
      }

      pendingToggleIdsRef.current.add(taskId);
      const completing = existing.status !== TASK_STATUS.COMPLETED;
      const nextStatus = completing
        ? TASK_STATUS.COMPLETED
        : TASK_STATUS.PENDING;
      const nowIso = new Date().toISOString();

      const snapshotTasks = tasks;
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: nextStatus,
                completedAt: completing ? nowIso : null,
                actualMinutes: completing
                  ? t.actualMinutes ?? t.estimatedMinutes
                  : t.actualMinutes,
                updatedAt: nowIso,
              }
            : t
        )
      );
      setError(null);

      try {
        const payload = await apiRequest(`/api/tasks/${taskId}`, {
          method: "PATCH",
          body: JSON.stringify({
            status: nextStatus,
          }),
        });
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? payload.task : t))
        );
        if (Array.isArray(payload.activities)) {
          setActivities(payload.activities);
        }
        notify(
          completing ? "Task marked completed." : "Task reopened as pending."
        );
        return payload.task;
      } catch (err) {
        setTasks(snapshotTasks);
        const msg = err.message || "Failed to update task completion.";
        setError(msg);
        notify(msg, "error");
        return null;
      } finally {
        pendingToggleIdsRef.current.delete(taskId);
      }
    },
    [tasks, todayKey, notify]
  );

  const deleteTask = useCallback(
    async (taskId) => {
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest(`/api/tasks/${taskId}`, {
          method: "DELETE",
        });
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
        if (Array.isArray(payload.activities)) {
          setActivities(payload.activities);
        }
        notify("Task deleted.");
        return true;
      } catch (err) {
        const msg = err.message || "Failed to delete task.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  const rescheduleTask = useCallback(
    async (taskId, newDateKey) => {
      if (!isValidDateKey(newDateKey)) {
        throw new Error("Invalid scheduled date.");
      }
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest(`/api/tasks/${taskId}`, {
          method: "PATCH",
          body: JSON.stringify({ scheduledDate: newDateKey }),
        });
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? payload.task : t))
        );
        if (Array.isArray(payload.activities)) {
          setActivities(payload.activities);
        }
        notify("Task rescheduled.");
        return payload.task;
      } catch (err) {
        const msg = err.message || "Failed to reschedule task.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  // --- Subject Actions ---
  const createSubject = useCallback(
    async (input) => {
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest("/api/subjects", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setSubjects((prev) => [...prev, payload.subject]);
        notify("Subject created.");
        return payload.subject;
      } catch (err) {
        const msg = err.message || "Failed to create subject.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  const updateSubject = useCallback(
    async (subjectId, updates) => {
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest(`/api/subjects/${subjectId}`, {
          method: "PATCH",
          body: JSON.stringify(updates),
        });
        setSubjects((prev) =>
          prev.map((s) => (s.id === subjectId ? payload.subject : s))
        );
        notify("Subject updated.");
        return payload.subject;
      } catch (err) {
        const msg = err.message || "Failed to update subject.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  const deleteSubject = useCallback(
    async (subjectId, reassignToSubjectId = null, mode = null) => {
      setIsMutating(true);
      setError(null);
      try {
        const body = {};
        if (reassignToSubjectId) {
          body.reassignToSubjectId = reassignToSubjectId;
          body.mode = "reassign";
        } else if (mode === "unassign") {
          body.mode = "unassign";
        }

        const payload = await apiRequest(`/api/subjects/${subjectId}`, {
          method: "DELETE",
          body: JSON.stringify(body),
        });

        setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
        setTasks((prev) =>
          prev.map((t) =>
            t.subjectId === subjectId
              ? { ...t, subjectId: payload.reassignedToSubjectId ?? null }
              : t
          )
        );
        setEvents((prev) =>
          prev.map((ev) =>
            ev.subjectId === subjectId
              ? { ...ev, subjectId: payload.reassignedToSubjectId ?? null }
              : ev
          )
        );
        notify("Subject deleted.");
        return { ok: true, ...payload };
      } catch (err) {
        const msg = err.message || "Failed to delete subject.";
        setError(msg);
        notify(msg, "error");
        return { ok: false, error: msg };
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  // --- Calendar Event Actions (isolated from tasks & streaks) ---
  const createEvent = useCallback(
    async (input) => {
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest("/api/events", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setEvents((prev) =>
          sortEventsChronologically([...prev, payload.event])
        );
        notify("Calendar event added.");
        return payload.event;
      } catch (err) {
        const msg = err.message || "Failed to create calendar event.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  const updateEvent = useCallback(
    async (eventId, updates) => {
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest(`/api/events/${eventId}`, {
          method: "PATCH",
          body: JSON.stringify(updates),
        });
        setEvents((prev) =>
          sortEventsChronologically(
            prev.map((ev) => (ev.id === eventId ? payload.event : ev))
          )
        );
        notify("Calendar event updated.");
        return payload.event;
      } catch (err) {
        const msg = err.message || "Failed to update calendar event.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  const toggleEventStatus = useCallback(
    async (eventOrId) => {
      const target =
        typeof eventOrId === "string"
          ? events.find((ev) => ev.id === eventOrId)
          : eventOrId;
      if (!target) return null;

      const completing = target.status !== EVENT_STATUS.COMPLETED;
      const nextStatus = completing
        ? EVENT_STATUS.COMPLETED
        : isEventActionable(target)
        ? EVENT_STATUS.PENDING
        : null;

      const snapshotEvents = events;
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === target.id
            ? {
                ...ev,
                status: nextStatus,
                completedAt: completing ? new Date().toISOString() : null,
              }
            : ev
        )
      );

      try {
        const payload = await apiRequest(`/api/events/${target.id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus }),
        });
        setEvents((prev) =>
          prev.map((ev) => (ev.id === target.id ? payload.event : ev))
        );
        notify(
          completing ? "Event marked completed." : "Event marked incomplete."
        );
        return payload.event;
      } catch (err) {
        setEvents(snapshotEvents);
        const msg = err.message || "Failed to update event status.";
        notify(msg, "error");
        throw err;
      }
    },
    [events, notify]
  );

  const deleteEvent = useCallback(
    async (eventId) => {
      setIsMutating(true);
      setError(null);
      try {
        await apiRequest(`/api/events/${eventId}`, {
          method: "DELETE",
        });
        setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
        setViewingEventId((prev) => (prev === eventId ? null : prev));
        notify("Calendar event deleted.");
        return true;
      } catch (err) {
        const msg = err.message || "Failed to delete calendar event.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  // --- Quick Task Actions (independent personal to-dos; never touch streaks) ---
  const createQuickTask = useCallback(
    async (input) => {
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest("/api/quick-tasks", {
          method: "POST",
          body: JSON.stringify(input),
        });
        setQuickTasks((prev) => [payload.quickTask, ...prev]);
        notify("Quick task added.");
        return payload.quickTask;
      } catch (err) {
        const msg = err.message || "Failed to create quick task.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  const updateQuickTask = useCallback(
    async (quickTaskId, updates) => {
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest(`/api/quick-tasks/${quickTaskId}`, {
          method: "PATCH",
          body: JSON.stringify(updates),
        });
        setQuickTasks((prev) =>
          prev.map((qt) => (qt.id === quickTaskId ? payload.quickTask : qt))
        );
        notify("Quick task updated.");
        return payload.quickTask;
      } catch (err) {
        const msg = err.message || "Failed to update quick task.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  const toggleQuickTaskStatus = useCallback(
    async (quickTaskId) => {
      if (pendingQuickToggleIdsRef.current.has(quickTaskId)) return null;
      const existing = quickTasks.find((qt) => qt.id === quickTaskId);
      if (!existing) return null;

      pendingQuickToggleIdsRef.current.add(quickTaskId);
      const completing = existing.status !== QUICK_TASK_STATUS.COMPLETED;
      const nextStatus = completing
        ? QUICK_TASK_STATUS.COMPLETED
        : QUICK_TASK_STATUS.PENDING;
      const nowIso = new Date().toISOString();

      const snapshotQuickTasks = quickTasks;
      setQuickTasks((prev) =>
        prev.map((qt) =>
          qt.id === quickTaskId
            ? {
                ...qt,
                status: nextStatus,
                completedAt: completing ? nowIso : null,
                updatedAt: nowIso,
              }
            : qt
        )
      );

      try {
        const payload = await apiRequest(`/api/quick-tasks/${quickTaskId}`, {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus }),
        });
        setQuickTasks((prev) =>
          prev.map((qt) => (qt.id === quickTaskId ? payload.quickTask : qt))
        );
        notify(
          completing ? "Quick task completed." : "Quick task reopened."
        );
        return payload.quickTask;
      } catch (err) {
        setQuickTasks(snapshotQuickTasks);
        const msg = err.message || "Failed to update quick task.";
        notify(msg, "error");
        return null;
      } finally {
        pendingQuickToggleIdsRef.current.delete(quickTaskId);
      }
    },
    [quickTasks, notify]
  );

  const deleteQuickTask = useCallback(
    async (quickTaskId) => {
      setIsMutating(true);
      setError(null);
      try {
        await apiRequest(`/api/quick-tasks/${quickTaskId}`, {
          method: "DELETE",
        });
        setQuickTasks((prev) => prev.filter((qt) => qt.id !== quickTaskId));
        setViewingQuickTaskId((prev) => (prev === quickTaskId ? null : prev));
        notify("Quick task deleted.");
        return true;
      } catch (err) {
        const msg = err.message || "Failed to delete quick task.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  // --- Rest Day Actions ---
  const createRestDay = useCallback(
    async (input) => {
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest("/api/rest-days", {
          method: "POST",
          body: JSON.stringify(input),
        });
        if (Array.isArray(payload.restDays)) {
          setRestDays(payload.restDays);
        } else if (payload.restDay) {
          setRestDays((prev) => [...prev, payload.restDay]);
        }
        if (Array.isArray(payload.activities)) {
          setActivities(payload.activities);
        }
        notify("Rest period scheduled.");
        return payload.restDay;
      } catch (err) {
        const msg = err.message || "Failed to schedule rest period.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  const updateRestDay = useCallback(
    async (restDayId, updates) => {
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest(`/api/rest-days/${restDayId}`, {
          method: "PATCH",
          body: JSON.stringify(updates),
        });
        if (Array.isArray(payload.restDays)) {
          setRestDays(payload.restDays);
        }
        if (Array.isArray(payload.activities)) {
          setActivities(payload.activities);
        }
        notify("Rest period updated.");
        return payload.restDay;
      } catch (err) {
        const msg = err.message || "Failed to update rest period.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  const deleteRestDay = useCallback(
    async (restDayId) => {
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest(`/api/rest-days/${restDayId}`, {
          method: "DELETE",
        });
        if (Array.isArray(payload.restDays)) {
          setRestDays(payload.restDays);
        } else {
          setRestDays((prev) => prev.filter((r) => r.id !== restDayId));
        }
        if (Array.isArray(payload.activities)) {
          setActivities(payload.activities);
        }
        notify("Rest period cancelled.");
        return true;
      } catch (err) {
        const msg = err.message || "Failed to cancel rest period.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [notify]
  );

  // --- Settings & Planner Navigation ---
  const updateSettings = useCallback(
    async (partialSettings) => {
      const seq = ++settingsSeqRef.current;
      if (!settingsInFlightRef.current) {
        settingsSnapshotRef.current = settings;
        settingsInFlightRef.current = true;
      }
      setSettings((prev) => ({ ...prev, ...partialSettings }));
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest("/api/settings", {
          method: "PATCH",
          body: JSON.stringify(partialSettings),
        });
        const nextSettings = payload.settings;
        if (seq === settingsSeqRef.current) {
          settingsInFlightRef.current = false;
          settingsSnapshotRef.current = nextSettings;
          setSettings(nextSettings);
          if (Array.isArray(payload.activities)) {
            setActivities(payload.activities);
          }
          const nextToday = getTodayDateKey(nextSettings.timezone);
          if (nextToday) {
            setTodayKey(nextToday);
          }
          setCurrentHour(getCurrentHour(nextSettings.timezone));
          if (partialSettings.theme && nextSettings.theme) {
            syncThemeFromDatabase(nextSettings.theme);
          }
          notify("Preferences saved.");
        }
        return nextSettings;
      } catch (err) {
        if (seq === settingsSeqRef.current) {
          settingsInFlightRef.current = false;
          setSettings(settingsSnapshotRef.current);
        }
        const msg = err.message || "Failed to save settings.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        if (seq === settingsSeqRef.current) {
          setIsMutating(false);
        }
      }
    },
    [settings, syncThemeFromDatabase, notify]
  );

  const setSelectedPlannerDate = useCallback((dateKey) => {
    if (!isValidDateKey(dateKey)) return;
    setSelectedPlannerDateState(dateKey);
  }, []);

  const subjectMap = useMemo(() => {
    const map = new Map();
    for (const s of subjects) {
      map.set(s.id, s);
    }
    return map;
  }, [subjects]);

  const dashboardStats = useMemo(
    () => getDashboardStats(tasks, todayKey),
    [tasks, todayKey]
  );

  const restInfoByDate = useMemo(
    () => expandRestDaysToDateMap(restDays),
    [restDays]
  );

  const streakMetrics = useMemo(
    () =>
      calculateStreakMetrics(
        tasks,
        todayKey,
        settings.dailyTarget,
        settings.timezone,
        activities,
        restDays
      ),
    [
      tasks,
      todayKey,
      settings.dailyTarget,
      settings.timezone,
      activities,
      restDays,
    ]
  );

  const viewingEvent = useMemo(
    () => events.find((ev) => ev.id === viewingEventId) || null,
    [events, viewingEventId]
  );

  const viewingQuickTask = useMemo(
    () => quickTasks.find((qt) => qt.id === viewingQuickTaskId) || null,
    [quickTasks, viewingQuickTaskId]
  );

  const value = useMemo(
    () => ({
      user,
      setUser,
      subjects,
      tasks,
      events,
      quickTasks,
      settings,
      activities,
      restDays,
      restInfoByDate,
      todayKey,
      currentHour,
      selectedPlannerDate,
      isLoading,
      isMutating,
      error,
      toasts,
      dismissToast,
      notify,
      clearError,
      reloadData,
      subjectMap,
      dashboardStats,
      streakMetrics,
      taskModalState,
      openTaskModal,
      closeTaskModal,
      createTask,
      updateTask,
      toggleTaskStatus,
      deleteTask,
      rescheduleTask,
      eventModalState,
      openEventModal,
      closeEventModal,
      viewingEvent,
      openEventDetails,
      closeEventDetails,
      createEvent,
      updateEvent,
      toggleEventStatus,
      deleteEvent,
      quickTaskModalState,
      openQuickTaskModal,
      closeQuickTaskModal,
      viewingQuickTask,
      openQuickTaskDetails,
      closeQuickTaskDetails,
      createQuickTask,
      updateQuickTask,
      toggleQuickTaskStatus,
      deleteQuickTask,
      createSubject,
      updateSubject,
      deleteSubject,
      createRestDay,
      updateRestDay,
      deleteRestDay,
      updateSettings,
      setSelectedPlannerDate,
    }),
    [
      user,
      subjects,
      tasks,
      events,
      quickTasks,
      settings,
      activities,
      restDays,
      restInfoByDate,
      todayKey,
      currentHour,
      selectedPlannerDate,
      isLoading,
      isMutating,
      error,
      toasts,
      dismissToast,
      notify,
      clearError,
      reloadData,
      subjectMap,
      dashboardStats,
      streakMetrics,
      taskModalState,
      openTaskModal,
      closeTaskModal,
      createTask,
      updateTask,
      toggleTaskStatus,
      deleteTask,
      rescheduleTask,
      eventModalState,
      openEventModal,
      closeEventModal,
      viewingEvent,
      openEventDetails,
      closeEventDetails,
      createEvent,
      updateEvent,
      toggleEventStatus,
      deleteEvent,
      quickTaskModalState,
      openQuickTaskModal,
      closeQuickTaskModal,
      viewingQuickTask,
      openQuickTaskDetails,
      closeQuickTaskDetails,
      createQuickTask,
      updateQuickTask,
      toggleQuickTaskStatus,
      deleteQuickTask,
      createSubject,
      updateSubject,
      deleteSubject,
      createRestDay,
      updateRestDay,
      deleteRestDay,
      updateSettings,
      setSelectedPlannerDate,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return ctx;
}
