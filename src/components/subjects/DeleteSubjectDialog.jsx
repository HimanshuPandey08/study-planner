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
    otherSubjects[0]?.id || ""
  );
  const [error, setError] = useState("");

  const hasTasks = associatedTaskCount > 0;
  const canReassign = otherSubjects.length > 0;

  const handleConfirm = () => {
    if (hasTasks && !canReassign) {
      setError(
        "Create another subject or move/delete these tasks before removing your last subject."
      );
      return;
    }
    if (hasTasks && !reassignTargetId) {
      setError("Please select a subject to reassign the tasks to.");
      return;
    }
    const result = onConfirm(subject.id, hasTasks ? reassignTargetId : null);
    if (result && !result.ok) {
      setError(result.error);
      return;
    }
    onClose();
  };

  let message = `Are you sure you want to delete "${subject?.name}"?`;
  if (hasTasks && canReassign) {
    message = `"${subject?.name}" has ${associatedTaskCount} associated task${
      associatedTaskCount === 1 ? "" : "s"
    }. To avoid losing any tasks, choose another subject to reassign them to before deleting.`;
  } else if (hasTasks && !canReassign) {
    message = `"${subject?.name}" still has ${associatedTaskCount} associated task${
      associatedTaskCount === 1 ? "" : "s"
    }, and there are no other subjects to reassign them to. Tasks will not be silently deleted—please create another subject or delete the tasks first.`;
  }

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleConfirm}
      title="Delete subject"
      message={message}
      confirmLabel={
        hasTasks && canReassign ? "Reassign Tasks & Delete" : "Delete Subject"
      }
      cancelLabel="Cancel"
      variant="danger"
      confirmDisabled={hasTasks && !canReassign}
    >
      {hasTasks && canReassign && (
        <div className="space-y-1.5">
          <label
            htmlFor="reassign-subject"
            className="block text-xs font-semibold text-[var(--text-primary)]"
          >
            Reassign {associatedTaskCount} task
            {associatedTaskCount === 1 ? "" : "s"} to:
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
                {other.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <p className="text-xs text-[#E5486D] dark:text-[#F08AB7]">{error}</p>
      )}
    </ConfirmDialog>
  );
}
