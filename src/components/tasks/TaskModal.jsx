"use client";

import { useState } from "react";
import Link from "next/link";
import { PRIORITIES, PRIORITY_META } from "@/lib/constants";
import { validateTaskInput } from "@/lib/task-utils";
import { useApp } from "@/context/AppProvider";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";

const DURATION_PRESETS = [25, 45, 60, 90];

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
    editingTask?.subjectId ||
      defaultSubjectId ||
      (subjects.length > 0 ? subjects[0].id : "")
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

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      title,
      subjectId,
      description,
      scheduledDate,
      estimatedMinutes,
      actualMinutes: actualMinutes === "" ? null : actualMinutes,
      priority,
      notes,
    };

    const result = validateTaskInput(payload, subjects);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    onSave(payload);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Title */}
      <div>
        <label
          htmlFor="task-title"
          className="block text-xs font-semibold text-[#202538] mb-1.5"
        >
          Task title <span className="text-[#EC78A8]">*</span>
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
          className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#202538] placeholder:text-[#A0A7B5] bg-white focus:outline-none focus:ring-2 focus:ring-[#4F7DF3]/30 ${
            errors.title ? "border-[#E5486D]" : "border-[#E9ECF3]"
          }`}
          autoFocus
        />
        {errors.title && (
          <p className="mt-1 text-xs text-[#E5486D]">{errors.title}</p>
        )}
      </div>

      {/* Subject & Scheduled Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label
            htmlFor="task-subject"
            className="block text-xs font-semibold text-[#202538] mb-1.5"
          >
            Subject <span className="text-[#EC78A8]">*</span>
          </label>
          {subjects.length > 0 ? (
            <select
              id="task-subject"
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                if (errors.subjectId) {
                  setErrors((prev) => ({ ...prev, subjectId: null }));
                }
              }}
              className={`w-full rounded-xl border px-3 py-2.5 text-sm text-[#202538] bg-white focus:outline-none focus:ring-2 focus:ring-[#4F7DF3]/30 ${
                errors.subjectId ? "border-[#E5486D]" : "border-[#E9ECF3]"
              }`}
            >
              <option value="">Select a subject</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          ) : (
            <div className="rounded-xl border border-dashed border-[#E9ECF3] bg-[#F7F8FC] px-3 py-2 text-xs text-[#788197]">
              No subjects yet.{" "}
              <Link
                href="/subjects"
                onClick={onCancel}
                className="font-semibold text-[#4F7DF3] hover:underline"
              >
                Create a subject first
              </Link>
              .
            </div>
          )}
          {errors.subjectId && (
            <p className="mt-1 text-xs text-[#E5486D]">{errors.subjectId}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="task-date"
            className="block text-xs font-semibold text-[#202538] mb-1.5"
          >
            Scheduled date <span className="text-[#EC78A8]">*</span>
          </label>
          <input
            id="task-date"
            type="date"
            value={scheduledDate}
            onChange={(e) => {
              setScheduledDate(e.target.value);
              if (errors.scheduledDate) {
                setErrors((prev) => ({ ...prev, scheduledDate: null }));
              }
            }}
            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#202538] bg-white focus:outline-none focus:ring-2 focus:ring-[#4F7DF3]/30 ${
              errors.scheduledDate ? "border-[#E5486D]" : "border-[#E9ECF3]"
            }`}
          />
          {errors.scheduledDate && (
            <p className="mt-1 text-xs text-[#E5486D]">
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
            className="block text-xs font-semibold text-[#202538] mb-1.5"
          >
            Estimated duration (mins) <span className="text-[#EC78A8]">*</span>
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
            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#202538] bg-white focus:outline-none focus:ring-2 focus:ring-[#4F7DF3]/30 ${
              errors.estimatedMinutes ? "border-[#E5486D]" : "border-[#E9ECF3]"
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
                    ? "bg-[#4F7DF3]/10 text-[#4F7DF3] border-[#4F7DF3]/30"
                    : "bg-[#F7F8FC] text-[#788197] border-[#E9ECF3] hover:text-[#202538]"
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
          {errors.estimatedMinutes && (
            <p className="mt-1 text-xs text-[#E5486D]">
              {errors.estimatedMinutes}
            </p>
          )}
        </div>

        <div>
          <span className="block text-xs font-semibold text-[#202538] mb-1.5">
            Priority <span className="text-[#EC78A8]">*</span>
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
                      ? "bg-[#4F7DF3]/10 border-[#4F7DF3] text-[#202538] ring-1 ring-[#4F7DF3]/30"
                      : "bg-white border-[#E9ECF3] text-[#788197] hover:bg-[#F7F8FC]"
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
            <p className="mt-1 text-xs text-[#E5486D]">{errors.priority}</p>
          )}
        </div>
      </div>

      {/* Actual minutes when editing */}
      {isEditing && (
        <div>
          <label
            htmlFor="task-actual-duration"
            className="block text-xs font-semibold text-[#202538] mb-1.5"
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
            className={`w-full rounded-xl border px-3.5 py-2 text-sm text-[#202538] placeholder:text-[#A0A7B5] bg-white focus:outline-none focus:ring-2 focus:ring-[#4F7DF3]/30 ${
              errors.actualMinutes ? "border-[#E5486D]" : "border-[#E9ECF3]"
            }`}
          />
          {errors.actualMinutes && (
            <p className="mt-1 text-xs text-[#E5486D]">
              {errors.actualMinutes}
            </p>
          )}
        </div>
      )}

      {/* Description */}
      <div>
        <label
          htmlFor="task-description"
          className="block text-xs font-semibold text-[#202538] mb-1.5"
        >
          Description <span className="text-[#A0A7B5] font-normal">(optional)</span>
        </label>
        <textarea
          id="task-description"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What specific topics or exercises will you cover?"
          className="w-full rounded-xl border border-[#E9ECF3] px-3.5 py-2 text-sm text-[#202538] placeholder:text-[#A0A7B5] bg-white focus:outline-none focus:ring-2 focus:ring-[#4F7DF3]/30 resize-y"
        />
      </div>

      {/* Notes */}
      <div>
        <label
          htmlFor="task-notes"
          className="block text-xs font-semibold text-[#202538] mb-1.5"
        >
          Study notes <span className="text-[#A0A7B5] font-normal">(optional)</span>
        </label>
        <textarea
          id="task-notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Key takeaways, page references, or reminders..."
          className="w-full rounded-xl border border-[#E9ECF3] px-3.5 py-2 text-sm text-[#202538] placeholder:text-[#A0A7B5] bg-white focus:outline-none focus:ring-2 focus:ring-[#4F7DF3]/30 resize-y"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E9ECF3]">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={subjects.length === 0}>
          {isEditing ? "Save Changes" : "Create Task"}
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

  const handleSave = (payload) => {
    if (editingTask) {
      updateTask(editingTask.id, payload);
    } else {
      createTask(payload);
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
