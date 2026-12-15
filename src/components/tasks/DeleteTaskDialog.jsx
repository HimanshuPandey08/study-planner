"use client";

import { useState } from "react";
import { TASK_STATUS } from "@/lib/constants";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";

export function DeleteTaskDialog({ task, isOpen, onClose, onConfirm }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isCompleted = task?.status === TASK_STATUS.COMPLETED;

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await onConfirm();
      setSubmitting(false);
    } catch (err) {
      setError(err?.message || "Failed to delete task. Please retry.");
      setSubmitting(false);
    }
  };

  return (
    <ConfirmDialog
      key={`${task?.id || "none"}-${isOpen}`}
      isOpen={isOpen}
      onClose={() => {
        if (!submitting) {
          setError("");
          onClose();
        }
      }}
      onConfirm={handleConfirm}
      title="Delete study task"
      message={
        task
          ? `Are you sure you want to delete "${task.title}"? This action cannot be undone.`
          : "Are you sure you want to delete this task?"
      }
      confirmLabel={submitting ? "Deleting..." : "Delete Task"}
      cancelLabel="Keep Task"
      variant="danger"
      confirmDisabled={submitting}
    >
      {isCompleted && (
        <div className="rounded-xl border border-[var(--accent-orange)]/30 bg-[var(--accent-orange)]/10 px-3 py-2 text-xs text-[var(--accent-orange-text)]">
          This task is marked completed. Deleting it will update the completed count and recalculate streak/analytics records for its completion date.
        </div>
      )}
      {error && (
        <p className="text-xs text-[#E5486D] dark:text-[#F08AB7]">{error}</p>
      )}
    </ConfirmDialog>
  );
}
