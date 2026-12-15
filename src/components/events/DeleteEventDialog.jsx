"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";

export function DeleteEventDialog({ event, isOpen, onClose, onConfirm }) {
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
      setError(err?.message || "Failed to delete calendar event. Please retry.");
      setSubmitting(false);
    }
  };

  return (
    <ConfirmDialog
      key={`${event?.id || "none"}-${isOpen}`}
      isOpen={isOpen}
      onClose={() => {
        if (!submitting) {
          setError("");
          onClose();
        }
      }}
      onConfirm={handleConfirm}
      title="Delete calendar event"
      message={
        event
          ? `Are you sure you want to delete "${event.title}"? This action cannot be undone.`
          : "Are you sure you want to delete this calendar event?"
      }
      confirmLabel={submitting ? "Deleting..." : "Delete Event"}
      cancelLabel="Keep Event"
      variant="danger"
      confirmDisabled={submitting}
    >
      {error && (
        <p className="text-xs text-[#E5486D] dark:text-[#F08AB7]">{error}</p>
      )}
    </ConfirmDialog>
  );
}
