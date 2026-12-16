"use client";

import { useState } from "react";
import {
  PRIORITIES,
  QUICK_TASK_CATEGORIES,
  QUICK_TASK_CATEGORY_OPTIONS,
  QUICK_TASK_PRIORITY_META,
} from "@/lib/constants";
import { addDays } from "@/lib/date-utils";
import {
  MAX_QUICK_TASK_DESCRIPTION_LENGTH,
  MAX_QUICK_TASK_TITLE_LENGTH,
  validateQuickTaskInput,
} from "@/lib/quick-task-utils";
import { useApp } from "@/context/AppProvider";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";
import { QuickTaskCategoryIcon } from "./QuickTaskCategoryIcon";

const FIELD_CLASS =
  "w-full rounded-xl border px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35";

function QuickTaskForm({
  editingQuickTask,
  defaultDate,
  todayKey,
  onSave,
  onCancel,
}) {
  const isEditing = Boolean(editingQuickTask);
  const tomorrowKey = todayKey ? addDays(todayKey, 1) : "";

  const [title, setTitle] = useState(editingQuickTask?.title || "");
  const [description, setDescription] = useState(
    editingQuickTask?.description || ""
  );
  const [dueDate, setDueDate] = useState(
    editingQuickTask?.dueDate || defaultDate || todayKey || ""
  );
  const [priority, setPriority] = useState(
    editingQuickTask?.priority || PRIORITIES.MEDIUM
  );
  const [category, setCategory] = useState(
    editingQuickTask?.category || QUICK_TASK_CATEGORIES.PERSONAL
  );
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const payload = {
      title,
      description,
      dueDate: dueDate || "",
      priority,
      category,
    };

    const result = validateQuickTaskInput(payload);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      await onSave(payload);
    } catch (err) {
      setSubmitError(err?.message || "Unable to save quick task.");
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
          htmlFor="quick-task-title"
          className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
        >
          Title <span className="text-[var(--accent-pink)]">*</span>
        </label>
        <input
          id="quick-task-title"
          type="text"
          maxLength={MAX_QUICK_TASK_TITLE_LENGTH}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((prev) => ({ ...prev, title: null }));
          }}
          placeholder="e.g., Buy notebooks, Call advisor, Pay hostel fee"
          className={`${FIELD_CLASS} ${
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

      {/* Category & Priority */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label
            htmlFor="quick-task-category"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Category
          </label>
          <div className="relative">
            <select
              id="quick-task-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={`${FIELD_CLASS} pl-9 pr-3 border-[var(--border-subtle)]`}
            >
              {QUICK_TASK_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none">
              <QuickTaskCategoryIcon category={category} className="h-4 w-4" />
            </span>
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
            Priority
          </span>
          <div
            className="grid grid-cols-3 gap-1.5"
            role="radiogroup"
            aria-label="Quick task priority"
          >
            {[PRIORITIES.HIGH, PRIORITIES.MEDIUM, PRIORITIES.LOW].map(
              (level) => {
                const meta = QUICK_TASK_PRIORITY_META[level];
                const active = priority === level;
                return (
                  <button
                    key={level}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setPriority(level)}
                    className={`h-[42px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? "border-[var(--accent-blue)] bg-[var(--accent-blue)]/10 text-[var(--text-primary)] ring-1 ring-[var(--accent-blue)]/25"
                        : "border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.dotColor }}
                    />
                    <span>{meta.label}</span>
                  </button>
                );
              }
            )}
          </div>
        </div>
      </div>

      {/* Mandatory Due Date */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="quick-task-due-date"
            className="block text-xs font-semibold text-[var(--text-primary)]"
          >
            Due date <span className="text-[var(--accent-pink)]">*</span>
          </label>
          <div className="flex items-center gap-2 text-[11px]">
            {todayKey && (
              <button
                type="button"
                onClick={() => {
                  setDueDate(todayKey);
                  if (errors.dueDate) {
                    setErrors((prev) => ({ ...prev, dueDate: null }));
                  }
                }}
                className="font-medium text-[var(--accent-blue)] hover:underline cursor-pointer"
              >
                Today
              </button>
            )}
            {tomorrowKey && (
              <button
                type="button"
                onClick={() => {
                  setDueDate(tomorrowKey);
                  if (errors.dueDate) {
                    setErrors((prev) => ({ ...prev, dueDate: null }));
                  }
                }}
                className="font-medium text-[var(--accent-blue)] hover:underline cursor-pointer"
              >
                Tomorrow
              </button>
            )}
          </div>
        </div>
        <input
          id="quick-task-due-date"
          type="date"
          required
          value={dueDate}
          onChange={(e) => {
            setDueDate(e.target.value);
            if (errors.dueDate) {
              setErrors((prev) => ({ ...prev, dueDate: null }));
            }
          }}
          className={`${FIELD_CLASS} ${
            errors.dueDate
              ? "border-[#E5486D] dark:border-[#F08AB7]"
              : "border-[var(--border-subtle)]"
          }`}
        />
        {errors.dueDate && (
          <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
            {errors.dueDate}
          </p>
        )}
      </div>

      {/* Optional Description */}
      <div>
        <label
          htmlFor="quick-task-description"
          className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
        >
          Notes / Details{" "}
          <span className="text-[var(--text-muted)] font-normal">
            (optional)
          </span>
        </label>
        <textarea
          id="quick-task-description"
          rows={2}
          maxLength={MAX_QUICK_TASK_DESCRIPTION_LENGTH}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (errors.description) {
              setErrors((prev) => ({ ...prev, description: null }));
            }
          }}
          placeholder="Store name, phone number, reference ID, or quick reminder..."
          className={`${FIELD_CLASS} py-2 resize-y ${
            errors.description
              ? "border-[#E5486D] dark:border-[#F08AB7]"
              : "border-[var(--border-subtle)]"
          }`}
        />
        {errors.description && (
          <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
            {errors.description}
          </p>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting
            ? isEditing
              ? "Saving..."
              : "Adding..."
            : isEditing
            ? "Save Quick Task"
            : "Add Quick Task"}
        </Button>
      </div>
    </form>
  );
}

export function QuickTaskModal() {
  const {
    quickTaskModalState,
    closeQuickTaskModal,
    todayKey,
    createQuickTask,
    updateQuickTask,
  } = useApp();

  const { isOpen, editingQuickTask, defaultDate } = quickTaskModalState;
  const isEditing = Boolean(editingQuickTask);

  const handleSave = async (payload) => {
    if (isEditing) {
      await updateQuickTask(editingQuickTask.id, payload);
    } else {
      await createQuickTask(payload);
    }
    closeQuickTaskModal();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={closeQuickTaskModal}
      title={isEditing ? "Edit Quick Task" : "Add Quick Task"}
      subtitle={
        isEditing
          ? "Update your personal reminder without affecting study streaks."
          : "Add a dated personal errand, call, or to-do separate from academic tasks."
      }
      maxWidth="max-w-md"
    >
      <QuickTaskForm
        key={`${editingQuickTask?.id || "new"}-${defaultDate || "none"}-${isOpen}`}
        editingQuickTask={editingQuickTask}
        defaultDate={defaultDate}
        todayKey={todayKey}
        onSave={handleSave}
        onCancel={closeQuickTaskModal}
      />
    </Modal>
  );
}
