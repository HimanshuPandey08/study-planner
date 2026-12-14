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
  DEFAULT_ANCHOR_DATE,
  DEFAULT_DAILY_TARGET,
  DEFAULT_TIMEZONE,
  TASK_STATUS,
} from "@/lib/constants";
import {
  getCurrentHour,
  getTodayDateKey,
  isValidDateKey,
} from "@/lib/date-utils";
import { calculateStreakMetrics } from "@/lib/streak-utils";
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
  const { syncThemeFromDatabase } = useTheme();

  const initialSettings = initialData?.settings || DEFAULT_SETTINGS;
  const initialToday =
    initialData?.todayKey ||
    getTodayDateKey(initialSettings.timezone) ||
    DEFAULT_ANCHOR_DATE;

  const [subjects, setSubjects] = useState(initialData?.subjects || []);
  const [tasks, setTasks] = useState(initialData?.tasks || []);
  const [settings, setSettings] = useState(initialSettings);
  const [activities, setActivities] = useState(initialData?.activities || []);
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

  const [taskModalState, setTaskModalState] = useState({
    isOpen: false,
    editingTask: null,
    defaultDate: null,
    defaultSubjectId: null,
  });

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
        data.todayKey ||
        getTodayDateKey(nextSettings.timezone) ||
        DEFAULT_ANCHOR_DATE;

      setSubjects(data.subjects || []);
      setTasks(data.tasks || []);
      setSettings(nextSettings);
      setActivities(data.activities || []);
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
            ...(completing ? { completedAt: nowIso } : {}),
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
    [tasks, notify]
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

  // --- Settings & Planner Navigation ---
  const updateSettings = useCallback(
    async (partialSettings) => {
      setIsMutating(true);
      setError(null);
      try {
        const payload = await apiRequest("/api/settings", {
          method: "PATCH",
          body: JSON.stringify(partialSettings),
        });
        const nextSettings = payload.settings;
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
        return nextSettings;
      } catch (err) {
        const msg = err.message || "Failed to save settings.";
        setError(msg);
        notify(msg, "error");
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [syncThemeFromDatabase, notify]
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

  const streakMetrics = useMemo(
    () =>
      calculateStreakMetrics(
        tasks,
        todayKey,
        settings.dailyTarget,
        settings.timezone,
        activities
      ),
    [tasks, todayKey, settings.dailyTarget, settings.timezone, activities]
  );

  const value = useMemo(
    () => ({
      subjects,
      tasks,
      settings,
      activities,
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
      createSubject,
      updateSubject,
      deleteSubject,
      updateSettings,
      setSelectedPlannerDate,
    }),
    [
      subjects,
      tasks,
      settings,
      activities,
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
      createSubject,
      updateSubject,
      deleteSubject,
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
