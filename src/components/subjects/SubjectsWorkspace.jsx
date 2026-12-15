"use client";

import { useMemo, useState } from "react";
import { BookOpen, Plus } from "lucide-react";
import { TASK_STATUS } from "@/lib/constants";
import { sortTasks } from "@/lib/task-utils";
import { useApp } from "@/context/AppProvider";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { DeleteTaskDialog } from "@/components/tasks/DeleteTaskDialog";
import { SubjectCard } from "./SubjectCard";
import { SubjectModal } from "./SubjectModal";
import { DeleteSubjectDialog } from "./DeleteSubjectDialog";
import { SubjectDetails } from "./SubjectDetails";

export function SubjectsWorkspace() {
  const {
    subjects,
    tasks,
    todayKey,
    settings,
    createSubject,
    updateSubject,
    deleteSubject,
    openTaskModal,
    toggleTaskStatus,
    deleteTask,
  } = useApp();

  const [selectedSubjectId, setSelectedSubjectId] = useState(
    subjects[0]?.id || null
  );
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [deletingSubject, setDeletingSubject] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);

  const statsBySubjectId = useMemo(() => {
    const map = new Map();
    for (const subject of subjects) {
      map.set(subject.id, {
        tasks: [],
        totalCount: 0,
        completedCount: 0,
        pendingCount: 0,
        completionPercent: 0,
      });
    }

    for (const task of tasks) {
      const entry = map.get(task.subjectId);
      if (!entry) continue;
      entry.tasks.push(task);
      entry.totalCount += 1;
      if (task.status === TASK_STATUS.COMPLETED) {
        entry.completedCount += 1;
      } else {
        entry.pendingCount += 1;
      }
    }

    for (const entry of map.values()) {
      entry.tasks = sortTasks(entry.tasks);
      entry.completionPercent =
        entry.totalCount > 0
          ? Math.round((entry.completedCount / entry.totalCount) * 100)
          : 0;
    }

    return map;
  }, [subjects, tasks]);

  const activeSubject =
    subjects.find((s) => s.id === selectedSubjectId) || subjects[0] || null;
  const activeSubjectTasks = activeSubject
    ? statsBySubjectId.get(activeSubject.id)?.tasks || []
    : [];

  const handleOpenCreate = () => {
    setEditingSubject(null);
    setSubjectModalOpen(true);
  };

  const handleOpenEdit = (subject) => {
    setEditingSubject(subject);
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = async (payload) => {
    if (editingSubject) {
      await updateSubject(editingSubject.id, payload);
    } else {
      const created = await createSubject(payload);
      setSelectedSubjectId(created.id);
    }
  };

  const deletingSubjectTasksCount = deletingSubject
    ? statsBySubjectId.get(deletingSubject.id)?.totalCount || 0
    : 0;

  return (
    <div className="space-y-6">
      {/* Top Overview Bar */}
      <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 shadow-[var(--card-shadow)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Subject Organization
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--text-primary)]">
              {subjects.length}
            </span>
            <span className="text-sm text-[var(--text-secondary)]">
              custom subject{subjects.length === 1 ? "" : "s"} •{" "}
              {tasks.length} total tasks
            </span>
          </div>
        </div>

        <Button onClick={handleOpenCreate}>
          <Plus className="h-4 w-4" />
          New Subject
        </Button>
      </div>

      {subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No subjects yet"
          description="Create your first study subject to group tasks, track subject progress, and inspect study distribution."
          action={
            <Button onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" />
              Create Your First Subject
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Subject Cards Grid */}
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {subjects.map((subject) => {
              const stats = statsBySubjectId.get(subject.id) || {
                totalCount: 0,
                completedCount: 0,
                pendingCount: 0,
                completionPercent: 0,
              };
              return (
                <SubjectCard
                  key={subject.id}
                  subject={subject}
                  stats={stats}
                  isSelected={activeSubject?.id === subject.id}
                  onSelect={(id) => setSelectedSubjectId(id)}
                  onEdit={handleOpenEdit}
                  onDelete={setDeletingSubject}
                />
              );
            })}
          </div>

          {/* Selected Subject Details */}
          <div className="xl:col-span-5 xl:sticky xl:top-22">
            <SubjectDetails
              subject={activeSubject}
              tasks={activeSubjectTasks}
              todayKey={todayKey}
              dateFormat={settings.dateFormat}
              onAddTask={(subjId) =>
                openTaskModal({
                  defaultDate: todayKey,
                  defaultSubjectId: subjId,
                })
              }
              onEditSubject={handleOpenEdit}
              onDeleteSubject={setDeletingSubject}
              onToggleTask={toggleTaskStatus}
              onEditTask={(t) => openTaskModal({ task: t })}
              onDeleteTask={setDeletingTask}
            />
          </div>
        </div>
      )}

      <SubjectModal
        isOpen={subjectModalOpen}
        editingSubject={editingSubject}
        existingSubjects={subjects}
        onClose={() => {
          setSubjectModalOpen(false);
          setEditingSubject(null);
        }}
        onSave={handleSaveSubject}
      />

      <DeleteSubjectDialog
        key={`${deletingSubject?.id || "none"}-${Boolean(deletingSubject)}`}
        subject={deletingSubject}
        associatedTaskCount={deletingSubjectTasksCount}
        otherSubjects={subjects.filter((s) => s.id !== deletingSubject?.id)}
        isOpen={Boolean(deletingSubject)}
        onClose={() => setDeletingSubject(null)}
        onConfirm={async (subjectId, reassignId, mode) => {
          const res = await deleteSubject(subjectId, reassignId, mode);
          if (res.ok && selectedSubjectId === subjectId) {
            setSelectedSubjectId(reassignId || null);
          }
          return res;
        }}
      />

      <DeleteTaskDialog
        task={deletingTask}
        isOpen={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={async () => {
          if (deletingTask) {
            await deleteTask(deletingTask.id);
            setDeletingTask(null);
          }
        }}
      />
    </div>
  );
}
