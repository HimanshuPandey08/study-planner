"use client";

import { useState } from "react";
import { CalendarArrowUp } from "lucide-react";
import { addDays, formatDisplayDate, isValidDateKey } from "@/lib/date-utils";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";

function RescheduleForm({ task, todayKey, dateFormat, onConfirm, onClose }) {
  const baseDate =
    task.scheduledDate >= todayKey ? task.scheduledDate : todayKey;
  const [targetDate, setTargetDate] = useState(addDays(baseDate, 1));
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const presets = [
    { label: "Today", date: todayKey },
    { label: "Tomorrow", date: addDays(todayKey, 1) },
    { label: "In 3 days", date: addDays(todayKey, 3) },
    { label: "Next week", date: addDays(todayKey, 7) },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!isValidDateKey(targetDate)) {
      setError("Please select a valid date.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await onConfirm(targetDate);
    } catch (err) {
      setError(err?.message || "Unable to reschedule task.");
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)] p-3">
        <p className="text-xs text-[var(--text-secondary)]">
          Task to reschedule
        </p>
        <p className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
          {task.title}
        </p>
        <p className="text-xs text-[var(--text-secondary)] mt-1">
          Currently scheduled:{" "}
          <span className="font-medium text-[var(--text-primary)]">
            {formatDisplayDate(task.scheduledDate, dateFormat)}
          </span>
        </p>
      </div>

      <div>
        <span className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
          Quick options
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setTargetDate(preset.date);
                setError("");
              }}
              className={`px-2.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                targetDate === preset.date
                  ? "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/40"
                  : "bg-[var(--surface)] dark:bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label
          htmlFor="reschedule-date"
          className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
        >
          New scheduled date
        </label>
        <input
          id="reschedule-date"
          type="date"
          value={targetDate}
          onChange={(e) => {
            setTargetDate(e.target.value);
            setError("");
          }}
          className="w-full rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
        />
        {error && (
          <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
            {error}
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          <CalendarArrowUp className="h-4 w-4" />
          {submitting ? "Moving..." : "Move Task"}
        </Button>
      </div>
    </form>
  );
}

export function RescheduleTaskModal({
  task,
  isOpen,
  todayKey,
  dateFormat,
  onClose,
  onConfirm,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Reschedule Task"
      subtitle="Move this study session to another date without losing any notes."
      maxWidth="max-w-md"
    >
      {task && (
        <RescheduleForm
          key={`${task.id}-${isOpen}`}
          task={task}
          todayKey={todayKey}
          dateFormat={dateFormat}
          onConfirm={async (newDate) => {
            await onConfirm(task.id, newDate);
            onClose();
          }}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}
