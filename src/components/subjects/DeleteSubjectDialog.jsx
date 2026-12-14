"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";

export function DeleteSubjectDialog({
  subject,
  associatedTaskCount,
  otherSubjects,
  isOpen,
  onClose,
  onConfirm,
}) {
  const [reassignTargetId, setReassignTargetId] = useState(
    otherSubjects[0]?.id || "__UNASSIGN__"
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const hasTasks = associatedTaskCount > 0;
  const canReassign = otherSubjects.length > 0;

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError("");

    const isUnassign =
      !hasTasks || !canReassign || reassignTargetId === "__UNASSIGN__";
    const result = await onConfirm(
      subject.id,
      isUnassign ? null : reassignTargetId,
      hasTasks && isUnassign ? "unassign" : null
    );

    if (result && !result.ok) {
      setError(result.error || "Unable to delete subject.");
      setSubmitting(false);
      return;
    }
    onClose();
  };

  let message = `Are you sure you want to delete "${subject?.name}"?`;
  if (hasTasks && canReassign) {
    message = `"${subject?.name}" has ${associatedTaskCount} associated task${
      associatedTaskCount === 1 ? "" : "s"
    }. Tasks will never be deleted—choose another subject to reassign them to, or leave them unassigned.`;
  } else if (hasTasks && !canReassign) {
    message = `"${subject?.name}" has ${associatedTaskCount} associated task${
      associatedTaskCount === 1 ? "" : "s"
    }. Deleting this subject will keep all tasks intact as unassigned tasks.`;
  }

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleConfirm}
      title="Delete subject"
      message={message}
      confirmLabel={
        submitting
          ? "Deleting..."
          : hasTasks && canReassign && reassignTargetId !== "__UNASSIGN__"
          ? "Reassign Tasks & Delete"
          : hasTasks
          ? "Unassign Tasks & Delete"
          : "Delete Subject"
      }
      cancelLabel="Cancel"
      variant="danger"
      confirmDisabled={submitting}
    >
      {hasTasks && canReassign && (
        <div className="space-y-1.5">
          <label
            htmlFor="reassign-subject"
            className="block text-xs font-semibold text-[var(--text-primary)]"
          >
            Handling for {associatedTaskCount} task
            {associatedTaskCount === 1 ? "" : "s"}:
          </label>
          <select
            id="reassign-subject"
            value={reassignTargetId}
            onChange={(e) => {
              setReassignTargetId(e.target.value);
              setError("");
            }}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
          >
            {otherSubjects.map((other) => (
              <option key={other.id} value={other.id}>
                Reassign to {other.name}
              </option>
            ))}
            <option value="__UNASSIGN__">Leave tasks unassigned</option>
          </select>
        </div>
      )}

      {error && (
        <p className="text-xs text-[#E5486D] dark:text-[#F08AB7]">{error}</p>
      )}
    </ConfirmDialog>
  );
}
