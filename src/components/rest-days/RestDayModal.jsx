"use client";

import { useState } from "react";
import { CalendarDays, Coffee, Loader2 } from "lucide-react";
import {
  MAX_REST_REASON_LENGTH,
  validateRestDayInput,
} from "@/lib/rest-day-utils";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";

const INPUT_CLASS =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35";

function RestDayForm({
  editingRestDay,
  defaultDate,
  todayKey,
  allRestDays,
  onSave,
  onClose,
}) {
  const isEditing = Boolean(editingRestDay);
  const initialStart =
    editingRestDay?.startDate ||
    (defaultDate && defaultDate >= todayKey ? defaultDate : todayKey);
  const initialEnd = editingRestDay?.endDate || initialStart;

  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);
  const [reason, setReason] = useState(editingRestDay?.reason || "");
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isActivePeriod =
    isEditing && editingRestDay.startDate < todayKey;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const validation = validateRestDayInput(
      { startDate, endDate, reason },
      todayKey,
      {
        existingRestDay: editingRestDay,
        allRestDays,
      }
    );

    if (!validation.isValid) {
      setErrors(validation.errors);
      setSubmitError(validation.errors.overlap || "");
      return;
    }

    setSubmitting(true);
    setErrors({});
    setSubmitError("");

    try {
      await onSave(validation.normalized);
      onClose();
    } catch (err) {
      setSubmitError(
        err?.message || "Unable to save rest period. Please try again."
      );
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="rounded-xl bg-[var(--accent-purple)]/10 border border-[var(--accent-purple)]/25 p-3 flex items-start gap-2.5 text-xs text-[var(--text-secondary)]">
        <Coffee className="h-4 w-4 text-[var(--accent-indigo)] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Rest days pause daily task-goal requirements and preserve your existing streak without inflating productive days. Schedule rest prospectively for today or future dates.
        </p>
      </div>

      {submitError && (
        <div className="rounded-xl border border-[#E5486D]/35 bg-[#E5486D]/10 px-3 py-2 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
          {submitError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label
            htmlFor="rest-start-date"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Start date
          </label>
          <input
            id="rest-start-date"
            type="date"
            min={isActivePeriod ? editingRestDay.startDate : todayKey}
            disabled={isActivePeriod}
            value={startDate}
            onChange={(e) => {
              const nextStart = e.target.value;
              setStartDate(nextStart);
              if (endDate < nextStart) setEndDate(nextStart);
              setErrors((prev) => ({ ...prev, startDate: null, overlap: null }));
            }}
            className={`${INPUT_CLASS} ${isActivePeriod ? "opacity-70 cursor-not-allowed" : ""}`}
          />
          {errors.startDate && (
            <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
              {errors.startDate}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="rest-end-date"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            End date
          </label>
          <input
            id="rest-end-date"
            type="date"
            min={startDate || todayKey}
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setErrors((prev) => ({ ...prev, endDate: null, overlap: null }));
            }}
            className={INPUT_CLASS}
          />
          {errors.endDate && (
            <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
              {errors.endDate}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="rest-reason"
          className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
        >
          Label / reason <span className="text-[var(--text-muted)] font-normal">(optional)</span>
        </label>
        <input
          id="rest-reason"
          type="text"
          maxLength={MAX_REST_REASON_LENGTH}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            if (errors.reason) setErrors((prev) => ({ ...prev, reason: null }));
          }}
          placeholder="e.g., Exam recovery, Winter break, Family trip"
          className={INPUT_CLASS}
        />
        {errors.reason && (
          <p className="mt-1 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
            {errors.reason}
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button variant="secondary" disabled={submitting} onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <CalendarDays className="h-4 w-4" />
              <span>{isEditing ? "Save Rest Period" : "Schedule Rest"}</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

export function RestDayModal({
  isOpen,
  onClose,
  editingRestDay = null,
  defaultDate = null,
  todayKey,
  allRestDays = [],
  onSave,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingRestDay ? "Edit Rest Period" : "Schedule Rest Days"}
      subtitle="Single day, weekend, week, or extended break"
      maxWidth="max-w-md"
    >
      <RestDayForm
        key={`${editingRestDay?.id || "new"}-${defaultDate || ""}-${isOpen}`}
        editingRestDay={editingRestDay}
        defaultDate={defaultDate}
        todayKey={todayKey}
        allRestDays={allRestDays}
        onSave={onSave}
        onClose={onClose}
      />
    </Modal>
  );
}
