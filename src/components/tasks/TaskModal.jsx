"use client";

import { useState } from "react";
import Link from "next/link";
import { PRIORITIES, PRIORITY_META } from "@/lib/constants";
import { validateTaskInput } from "@/lib/task-utils";
import { useApp } from "@/context/AppProvider";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";

const DURATION_PRESETS = [25, 45, 60, 90];

const FIELD_BASE_CLASS =
  "w-full rounded-xl border px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35";

function TaskForm({
  editingTask,
  defaultDate,
  defaultSubjectId,
  subjects,
  todayKey,
  onSave,
  onCancel,
}) {
  const isEditing = Boolean(editingTask);

  const [title, setTitle] = useState(editingTask?.title || "");
  const [subjectId, setSubjectId] = useState(
    editingTask
      ? editingTask.subjectId || ""
      : defaultSubjectId || (subjects.length > 0 ? subjects[0].id : "")
  );
  const [description, setDescription] = useState(
    editingTask?.description || ""
  );
  const [scheduledDate, setScheduledDate] = useState(
    editingTask?.scheduledDate || defaultDate || todayKey
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    editingTask?.estimatedMinutes !== undefined
      ? String(editingTask.estimatedMinutes)
      : "45"
  );
  const [actualMinutes, setActualMinutes] = useState(
    editingTask?.actualMinutes !== null &&
      editingTask?.actualMinutes !== undefined
      ? String(editingTask.actualMinutes)
      : ""
  );
  const [priority, setPriority] = useState(
    editingTask?.priority || PRIORITIES.MEDIUM
  );
  const [notes, setNotes] = useState(editingTask?.notes || "");
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const payload = {
      title,
      subjectId: subjectId || null,
      description,
      scheduledDate,
      estimatedMinutes: Number(estimatedMinutes),
      actualMinutes: actualMinutes === "" ? null : Number(actualMinutes),
      priority,
      notes,
    };

    const result = validateTaskInput(payload, subjects, {
      allowUnassigned: true,
    });
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      await onSave(payload);
    } catch (err) {
      setSubmitError(err?.message || "Unable to save task. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {submitError && (
        <div className="rounded-xl border border-[#E5486D]/35 bg-[#E5486D]/10 px-3 py-2 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
          {submitError}
        </div>
      )}

      {/* Title */}
      <div>
        <label
          htmlFor="task-title"
          className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
        >
          Task title <span className="text-[var(--accent-pink)]">*</span>
        </label>
        <input
          id="task-title"
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((prev) => ({ ...prev, title: null }));
          }}
          placeholder="e.g., Review graph traversal algorithms"
          className={`${FIELD_BASE_CLASS} ${
            errors.title
              ? "border-[#E5486D] dark:border-[#F08AB7]"
              : "border-[var(--border-subtle)]"
          }`}
          autoFocus
        />
        {errors.title && (
          <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
            {errors.title}
          </p>
        )}
      </div>

      {/* Subject & Scheduled Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="task-subject"
              className="block text-xs font-semibold text-[var(--text-primary)]"
            >
              Subject
            </label>
            {subjects.length === 0 && (
              <Link
                href="/subjects"
                onClick={onCancel}
                className="text-[11px] font-medium text-[var(--accent-blue)] hover:underline"
              >
                + Manage subjects
              </Link>
            )}
          </div>
          <select
            id="task-subject"
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              if (errors.subjectId) {
                setErrors((prev) => ({ ...prev, subjectId: null }));
              }
            }}
            className={`${FIELD_BASE_CLASS} px-3 ${
              errors.subjectId
                ? "border-[#E5486D] dark:border-[#F08AB7]"
                : "border-[var(--border-subtle)]"
            }`}
          >
            <option value="">No subject (Unassigned)</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
          {errors.subjectId && (
            <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
              {errors.subjectId}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="task-date"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Scheduled date <span className="text-[var(--accent-pink)]">*</span>
          </label>
          <input
            id="task-date"
            type="date"
            disabled={isEditing && editingTask.status === "COMPLETED"}
            value={scheduledDate}
            onChange={(e) => {
              setScheduledDate(e.target.value);
              if (errors.scheduledDate) {
                setErrors((prev) => ({ ...prev, scheduledDate: null }));
              }
            }}
            className={`${FIELD_BASE_CLASS} ${
              isEditing && editingTask.status === "COMPLETED"
                ? "opacity-70 cursor-not-allowed"
                : ""
            } ${
              errors.scheduledDate
                ? "border-[#E5486D] dark:border-[#F08AB7]"
                : "border-[var(--border-subtle)]"
            }`}
          />
          {isEditing && editingTask.status === "COMPLETED" && (
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              Reopen this task before rescheduling it to another date.
            </p>
          )}
          {errors.scheduledDate && (
            <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
              {errors.scheduledDate}
            </p>
          )}
        </div>
      </div>

      {/* Estimated Duration & Priority */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label
            htmlFor="task-duration"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Estimated duration (mins){" "}
            <span className="text-[var(--accent-pink)]">*</span>
          </label>
          <input
            id="task-duration"
            type="number"
            min="1"
            max="1440"
            value={estimatedMinutes}
            onChange={(e) => {
              setEstimatedMinutes(e.target.value);
              if (errors.estimatedMinutes) {
                setErrors((prev) => ({ ...prev, estimatedMinutes: null }));
              }
            }}
            className={`${FIELD_BASE_CLASS} ${
              errors.estimatedMinutes
                ? "border-[#E5486D] dark:border-[#F08AB7]"
                : "border-[var(--border-subtle)]"
            }`}
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {DURATION_PRESETS.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  setEstimatedMinutes(String(mins));
                  if (errors.estimatedMinutes) {
                    setErrors((prev) => ({ ...prev, estimatedMinutes: null }));
                  }
                }}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                  Number(estimatedMinutes) === mins
                    ? "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/35"
                    : "bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]"
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
          {errors.estimatedMinutes && (
            <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
              {errors.estimatedMinutes}
            </p>
          )}
        </div>

        <div>
          <span className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
            Priority <span className="text-[var(--accent-pink)]">*</span>
          </span>
          <div
            className="grid grid-cols-3 gap-2"
            role="radiogroup"
            aria-label="Task priority"
          >
            {Object.values(PRIORITIES).map((level) => {
              const meta = PRIORITY_META[level];
              const selected = priority === level;
              return (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setPriority(level)}
                  className={`h-10 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    selected
                      ? "bg-[var(--accent-blue)]/12 border-[var(--accent-blue)] text-[var(--text-primary)] ring-1 ring-[var(--accent-blue)]/30"
                      : "bg-[var(--surface)] dark:bg-[var(--surface-secondary)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] dark:hover:bg-[var(--surface-track)]"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: meta.dotColor }}
                    aria-hidden="true"
                  />
                  {meta.label}
                </button>
              );
            })}
          </div>
          {errors.priority && (
            <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
              {errors.priority}
            </p>
          )}
        </div>
      </div>

      {/* Actual minutes when editing */}
      {isEditing && (
        <div>
          <label
            htmlFor="task-actual-duration"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Actual study duration (mins, optional)
          </label>
          <input
            id="task-actual-duration"
            type="number"
            min="0"
            max="1440"
            value={actualMinutes}
            onChange={(e) => {
              setActualMinutes(e.target.value);
              if (errors.actualMinutes) {
                setErrors((prev) => ({ ...prev, actualMinutes: null }));
              }
            }}
            placeholder="Leave blank to use estimated duration"
            className={`${FIELD_BASE_CLASS} py-2 ${
              errors.actualMinutes
                ? "border-[#E5486D] dark:border-[#F08AB7]"
                : "border-[var(--border-subtle)]"
            }`}
          />
          {errors.actualMinutes && (
            <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
              {errors.actualMinutes}
            </p>
          )}
        </div>
      )}

      {/* Description */}
      <div>
        <label
          htmlFor="task-description"
          className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
        >
          Description{" "}
          <span className="text-[var(--text-muted)] font-normal">
            (optional)
          </span>
        </label>
        <textarea
          id="task-description"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What specific topics or exercises will you cover?"
          className={`${FIELD_BASE_CLASS} py-2 border-[var(--border-subtle)] resize-y`}
        />
      </div>

      {/* Notes */}
      <div>
        <label
          htmlFor="task-notes"
          className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
        >
          Study notes{" "}
          <span className="text-[var(--text-muted)] font-normal">
            (optional)
          </span>
        </label>
        <textarea
          id="task-notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Key takeaways, page references, or reminders..."
          className={`${FIELD_BASE_CLASS} py-2 border-[var(--border-subtle)] resize-y`}
        />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting
            ? isEditing
              ? "Saving..."
              : "Creating..."
            : isEditing
            ? "Save Changes"
            : "Create Task"}
        </Button>
      </div>
    </form>
  );
}

export function TaskModal() {
  const {
    subjects,
    todayKey,
    taskModalState,
    closeTaskModal,
    createTask,
    updateTask,
  } = useApp();

  const { isOpen, editingTask, defaultDate, defaultSubjectId } = taskModalState;

  const handleSave = async (payload) => {
    if (editingTask) {
      await updateTask(editingTask.id, payload);
    } else {
      await createTask(payload);
    }
    closeTaskModal();
  };

  const formKey = `${editingTask?.id || "new"}-${defaultDate || todayKey}-${
    defaultSubjectId || "none"
  }-${isOpen}`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={closeTaskModal}
      title={editingTask ? "Edit Study Task" : "Create Study Task"}
      subtitle={
        editingTask
          ? "Update your study session details or notes."
          : "Schedule a focused study task for any date."
      }
      maxWidth="max-w-lg"
    >
      <TaskForm
        key={formKey}
        editingTask={editingTask}
        defaultDate={defaultDate}
        defaultSubjectId={defaultSubjectId}
        subjects={subjects}
        todayKey={todayKey}
        onSave={handleSave}
        onCancel={closeTaskModal}
      />
    </Modal>
  );
}
