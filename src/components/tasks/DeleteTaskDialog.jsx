"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";

export function DeleteTaskDialog({ task, isOpen, onClose, onConfirm }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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
      {error && (
        <p className="text-xs text-[#E5486D] dark:text-[#F08AB7]">{error}</p>
      )}
    </ConfirmDialog>
  );
}
