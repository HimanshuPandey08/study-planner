"use client";

import { ConfirmDialog } from "@/components/common/ConfirmDialog";

export function DeleteTaskDialog({ task, isOpen, onClose, onConfirm }) {
  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Delete study task"
      message={
        task
          ? `Are you sure you want to delete "${task.title}"? This action cannot be undone.`
          : "Are you sure you want to delete this task?"
      }
      confirmLabel="Delete Task"
      cancelLabel="Keep Task"
      variant="danger"
    />
  );
}
