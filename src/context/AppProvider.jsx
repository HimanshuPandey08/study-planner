"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  DEFAULT_ANCHOR_DATE,
  DEFAULT_TIMEZONE,
  TASK_STATUS,
} from "@/lib/constants";
import {
  getCurrentHour,
  getTodayDateKey,
  isValidDateKey,
} from "@/lib/date-utils";
import { createInitialAppState } from "@/lib/mock-data";
import { calculateStreakMetrics } from "@/lib/streak-utils";
import { getDashboardStats } from "@/lib/task-utils";

const SERVER_SNAPSHOT = {
  ...createInitialAppState(DEFAULT_ANCHOR_DATE),
  todayKey: DEFAULT_ANCHOR_DATE,
  currentHour: 12,
  selectedPlannerDate: DEFAULT_ANCHOR_DATE,
  isHydrated: false,
};

let clientState = null;
const listeners = new Set();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getServerSnapshot() {
  return SERVER_SNAPSHOT;
}

function getClientSnapshot() {
  if (!clientState) {
    const todayKey = getTodayDateKey(DEFAULT_TIMEZONE) || DEFAULT_ANCHOR_DATE;
    const currentHour = getCurrentHour(DEFAULT_TIMEZONE);
    clientState = {
      ...createInitialAppState(todayKey),
      todayKey,
      currentHour,
      selectedPlannerDate: todayKey,
      isHydrated: true,
    };
  }
  return clientState;
}

function updateClientState(updater) {
  const prev = getClientSnapshot();
  clientState = updater(prev);
  emitChange();
}

function generateId(prefix) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const state = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  // Shared modal state for Task creation / editing (accessible from Header & pages)
  const [taskModalState, setTaskModalState] = useState({
    isOpen: false,
    editingTask: null,
    defaultDate: null,
    defaultSubjectId: null,
  });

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
  const createTask = useCallback((input) => {
    const now = new Date().toISOString();
    const newTask = {
      id: generateId("task"),
      title: input.title.trim(),
      subjectId: input.subjectId,
      description: (input.description || "").trim(),
      scheduledDate: input.scheduledDate,
      estimatedMinutes: Number(input.estimatedMinutes),
      actualMinutes:
        input.actualMinutes !== undefined &&
        input.actualMinutes !== null &&
        input.actualMinutes !== ""
          ? Number(input.actualMinutes)
          : null,
      priority: input.priority,
      status: TASK_STATUS.PENDING,
      notes: (input.notes || "").trim(),
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    updateClientState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
    }));

    return newTask;
  }, []);

  const updateTask = useCallback((taskId, updates) => {
    const now = new Date().toISOString();
    updateClientState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== taskId) return task;
        const nextStatus = updates.status ?? task.status;
        let nextCompletedAt = task.completedAt;
        if (
          nextStatus === TASK_STATUS.COMPLETED &&
          task.status !== TASK_STATUS.COMPLETED
        ) {
          nextCompletedAt = now;
        } else if (nextStatus === TASK_STATUS.PENDING) {
          nextCompletedAt = null;
        }

        return {
          ...task,
          ...updates,
          title:
            updates.title !== undefined ? updates.title.trim() : task.title,
          description:
            updates.description !== undefined
              ? updates.description.trim()
              : task.description,
          notes:
            updates.notes !== undefined ? updates.notes.trim() : task.notes,
          estimatedMinutes:
            updates.estimatedMinutes !== undefined
              ? Number(updates.estimatedMinutes)
              : task.estimatedMinutes,
          actualMinutes:
            updates.actualMinutes === "" || updates.actualMinutes === undefined
              ? task.actualMinutes
              : updates.actualMinutes === null
              ? null
              : Number(updates.actualMinutes),
          status: nextStatus,
          completedAt: nextCompletedAt,
          updatedAt: now,
        };
      }),
    }));
  }, []);

  const toggleTaskStatus = useCallback((taskId) => {
    const now = new Date().toISOString();
    updateClientState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== taskId) return task;
        const completing = task.status !== TASK_STATUS.COMPLETED;
        return {
          ...task,
          status: completing ? TASK_STATUS.COMPLETED : TASK_STATUS.PENDING,
          completedAt: completing ? now : null,
          actualMinutes: completing
            ? task.actualMinutes ?? task.estimatedMinutes
            : task.actualMinutes,
          updatedAt: now,
        };
      }),
    }));
  }, []);

  const deleteTask = useCallback((taskId) => {
    updateClientState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((task) => task.id !== taskId),
    }));
  }, []);

  const rescheduleTask = useCallback((taskId, newDateKey) => {
    if (!isValidDateKey(newDateKey)) return;
    const now = new Date().toISOString();
    updateClientState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              scheduledDate: newDateKey,
              updatedAt: now,
            }
          : task
      ),
    }));
  }, []);

  // --- Subject Actions ---
  const createSubject = useCallback((input) => {
    const now = new Date().toISOString();
    const newSubject = {
      id: generateId("subj"),
      name: input.name.trim(),
      description: (input.description || "").trim(),
      color: input.color,
      createdAt: now,
      updatedAt: now,
    };

    updateClientState((prev) => ({
      ...prev,
      subjects: [...prev.subjects, newSubject],
    }));

    return newSubject;
  }, []);

  const updateSubject = useCallback((subjectId, updates) => {
    const now = new Date().toISOString();
    updateClientState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((subject) =>
        subject.id === subjectId
          ? {
              ...subject,
              ...updates,
              name:
                updates.name !== undefined
                  ? updates.name.trim()
                  : subject.name,
              description:
                updates.description !== undefined
                  ? updates.description.trim()
                  : subject.description,
              updatedAt: now,
            }
          : subject
      ),
    }));
  }, []);

  const deleteSubject = useCallback((subjectId, reassignToSubjectId = null) => {
    const prev = getClientSnapshot();
    const associatedTasks = prev.tasks.filter((t) => t.subjectId === subjectId);

    if (associatedTasks.length > 0) {
      const validTarget =
        reassignToSubjectId &&
        reassignToSubjectId !== subjectId &&
        prev.subjects.some((s) => s.id === reassignToSubjectId);

      if (!validTarget) {
        return {
          ok: false,
          error:
            "This subject still has associated tasks. Reassign those tasks to another subject first.",
        };
      }
    }

    const now = new Date().toISOString();
    updateClientState((curr) => ({
      ...curr,
      tasks:
        associatedTasks.length > 0 && reassignToSubjectId
          ? curr.tasks.map((t) =>
              t.subjectId === subjectId
                ? { ...t, subjectId: reassignToSubjectId, updatedAt: now }
                : t
            )
          : curr.tasks,
      subjects: curr.subjects.filter((s) => s.id !== subjectId),
    }));

    return { ok: true };
  }, []);

  // --- Settings & Planner Navigation ---
  const updateSettings = useCallback((partialSettings) => {
    updateClientState((prev) => {
      const nextSettings = {
        ...prev.settings,
        ...partialSettings,
      };
      const nextTimezone = nextSettings.timezone || DEFAULT_TIMEZONE;
      const nextTodayKey = getTodayDateKey(nextTimezone) || prev.todayKey;
      const nextHour = getCurrentHour(nextTimezone);
      return {
        ...prev,
        settings: nextSettings,
        todayKey: nextTodayKey,
        currentHour: nextHour,
      };
    });
  }, []);

  const setSelectedPlannerDate = useCallback((dateKey) => {
    if (!isValidDateKey(dateKey)) return;
    updateClientState((prev) => ({
      ...prev,
      selectedPlannerDate: dateKey,
    }));
  }, []);

  const resetSampleData = useCallback(() => {
    updateClientState((prev) => {
      const todayKey = getTodayDateKey(prev.settings.timezone) || prev.todayKey;
      return {
        ...createInitialAppState(todayKey),
        todayKey,
        currentHour: getCurrentHour(prev.settings.timezone),
        selectedPlannerDate: todayKey,
        isHydrated: true,
      };
    });
  }, []);

  // Derived selectors shared across Dashboard, Header, Analytics, etc.
  const subjectMap = useMemo(() => {
    const map = new Map();
    for (const s of state.subjects) {
      map.set(s.id, s);
    }
    return map;
  }, [state.subjects]);

  const dashboardStats = useMemo(
    () => getDashboardStats(state.tasks, state.todayKey),
    [state.tasks, state.todayKey]
  );

  const streakMetrics = useMemo(
    () =>
      calculateStreakMetrics(
        state.tasks,
        state.todayKey,
        state.settings.dailyTarget,
        state.settings.timezone
      ),
    [
      state.tasks,
      state.todayKey,
      state.settings.dailyTarget,
      state.settings.timezone,
    ]
  );

  const value = useMemo(
    () => ({
      ...state,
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
      resetSampleData,
    }),
    [
      state,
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
      resetSampleData,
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
