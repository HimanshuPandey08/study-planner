"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { SUBJECT_COLORS } from "@/lib/constants";
import { validateSubjectInput } from "@/lib/task-utils";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";

function SubjectForm({ editingSubject, existingSubjects, onSave, onCancel }) {
  const isEditing = Boolean(editingSubject);
  const [name, setName] = useState(editingSubject?.name || "");
  const [description, setDescription] = useState(
    editingSubject?.description || ""
  );
  const [color, setColor] = useState(
    editingSubject?.color || SUBJECT_COLORS[0].value
  );
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const payload = { name, description, color };
    const result = validateSubjectInput(
      payload,
      existingSubjects,
      editingSubject?.id || null
    );
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      await onSave(payload);
    } catch (err) {
      setSubmitError(err?.message || "Unable to save subject.");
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

      <div>
        <label
          htmlFor="subject-name"
          className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
        >
          Subject name <span className="text-[var(--accent-pink)]">*</span>
        </label>
        <input
          id="subject-name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (errors.name) setErrors((prev) => ({ ...prev, name: null }));
          }}
          placeholder="e.g., Microeconomics, Physics 201, Spanish"
          className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35 ${
            errors.name
              ? "border-[#E5486D] dark:border-[#F08AB7]"
              : "border-[var(--border-subtle)]"
          }`}
          autoFocus
        />
        {errors.name && (
          <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
            {errors.name}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="subject-description"
          className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
        >
          Description{" "}
          <span className="text-[var(--text-muted)] font-normal">
            (optional)
          </span>
        </label>
        <textarea
          id="subject-description"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Topics, syllabus goals, or textbook notes..."
          className="w-full rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35 resize-y"
        />
      </div>

      <div>
        <span className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
          Color accent <span className="text-[var(--accent-pink)]">*</span>
        </span>
        <div
          className="flex flex-wrap gap-2.5"
          role="radiogroup"
          aria-label="Subject color"
        >
          {SUBJECT_COLORS.map((swatch) => {
            const selected = color === swatch.value;
            return (
              <button
                key={swatch.value}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={swatch.name}
                title={swatch.name}
                onClick={() => setColor(swatch.value)}
                className={`h-9 w-9 rounded-xl flex items-center justify-center transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                  selected
                    ? "ring-2 ring-offset-2 ring-[var(--text-primary)] ring-offset-[var(--surface)] scale-105"
                    : "hover:scale-105"
                }`}
                style={{ backgroundColor: swatch.value }}
              >
                {selected && <Check className="h-4 w-4 text-white stroke-[2.5]" />}
              </button>
            );
          })}
        </div>
        {errors.color && (
          <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
            {errors.color}
          </p>
        )}
      </div>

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
            ? "Save Subject"
            : "Create Subject"}
        </Button>
      </div>
    </form>
  );
}

export function SubjectModal({
  isOpen,
  editingSubject,
  existingSubjects,
  onClose,
  onSave,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingSubject ? "Edit Subject" : "Create Subject"}
      subtitle={
        editingSubject
          ? "Rename, update description, or change subject color."
          : "Add a custom study subject to organize your tasks."
      }
      maxWidth="max-w-md"
    >
      <SubjectForm
        key={`${editingSubject?.id || "new"}-${isOpen}`}
        editingSubject={editingSubject}
        existingSubjects={existingSubjects}
        onSave={async (payload) => {
          await onSave(payload);
          onClose();
        }}
        onCancel={onClose}
      />
    </Modal>
  );
}
