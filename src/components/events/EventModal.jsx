"use client";

import { useState } from "react";
import { EVENT_CATEGORIES, EVENT_CATEGORY_OPTIONS } from "@/lib/constants";
import {
  MAX_EVENT_DESCRIPTION_LENGTH,
  MAX_EVENT_TITLE_LENGTH,
  validateEventInput,
} from "@/lib/event-utils";
import { useApp } from "@/context/AppProvider";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";
import { EventCategoryIcon } from "./EventCategoryIcon";

const FIELD_CLASS =
  "w-full rounded-xl border px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35";

function EventForm({
  editingEvent,
  defaultDate,
  defaultSubjectId,
  subjects,
  todayKey,
  timezone,
  onSave,
  onCancel,
}) {
  const isEditing = Boolean(editingEvent);
  const initialStart = editingEvent?.startDate || defaultDate || todayKey;
  const initialEnd = editingEvent?.endDate || initialStart;

  const [title, setTitle] = useState(editingEvent?.title || "");
  const [category, setCategory] = useState(
    editingEvent?.category || EVENT_CATEGORIES.OTHER
  );
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);
  const [isAllDay, setIsAllDay] = useState(
    editingEvent ? Boolean(editingEvent.isAllDay) : true
  );
  const [startTime, setStartTime] = useState(editingEvent?.startTime || "10:00");
  const [endTime, setEndTime] = useState(editingEvent?.endTime || "");
  const [subjectId, setSubjectId] = useState(
    editingEvent ? editingEvent.subjectId || "" : defaultSubjectId || ""
  );
  const [description, setDescription] = useState(
    editingEvent?.description || ""
  );
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleStartDateChange = (nextStart) => {
    setStartDate(nextStart);
    if (!endDate || endDate < nextStart || endDate === startDate) {
      setEndDate(nextStart);
    }
    if (errors.startDate || errors.endDate) {
      setErrors((prev) => ({ ...prev, startDate: null, endDate: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const payload = {
      title,
      category,
      startDate,
      endDate: endDate || startDate,
      isAllDay,
      startTime: isAllDay ? null : startTime,
      endTime: isAllDay ? null : endTime || null,
      subjectId: subjectId || null,
      description,
    };

    const result = validateEventInput(payload, subjects);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      await onSave(payload);
    } catch (err) {
      setSubmitError(err?.message || "Unable to save calendar event.");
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
          htmlFor="event-title"
          className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
        >
          Event title <span className="text-[var(--accent-pink)]">*</span>
        </label>
        <input
          id="event-title"
          type="text"
          maxLength={MAX_EVENT_TITLE_LENGTH}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((prev) => ({ ...prev, title: null }));
          }}
          placeholder="e.g., Mathematics Final Examination"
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

      {/* Category Selection Cards / Grid */}
      <div>
        <span className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
          Category <span className="text-[var(--accent-pink)]">*</span>
        </span>
        <div
          className="grid grid-cols-2 sm:grid-cols-3 gap-2"
          role="radiogroup"
          aria-label="Event category"
        >
          {EVENT_CATEGORY_OPTIONS.map((item) => {
            const active = category === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setCategory(item.value);
                  if (errors.category) {
                    setErrors((prev) => ({ ...prev, category: null }));
                  }
                }}
                className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-[var(--accent-blue)] bg-[var(--accent-blue)]/10 text-[var(--text-primary)] ring-1 ring-[var(--accent-blue)]/25"
                    : "border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.dotColor }}
                />
                <EventCategoryIcon
                  category={item.value}
                  className="h-3.5 w-3.5 shrink-0"
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
        {errors.category && (
          <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
            {errors.category}
          </p>
        )}
      </div>

      {/* Start Date & End Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label
            htmlFor="event-start-date"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Start date <span className="text-[var(--accent-pink)]">*</span>
          </label>
          <input
            id="event-start-date"
            type="date"
            value={startDate}
            onChange={(e) => handleStartDateChange(e.target.value)}
            className={`${FIELD_CLASS} ${
              errors.startDate
                ? "border-[#E5486D] dark:border-[#F08AB7]"
                : "border-[var(--border-subtle)]"
            }`}
          />
          {errors.startDate && (
            <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
              {errors.startDate}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="event-end-date"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            End date{" "}
            <span className="text-[var(--text-muted)] font-normal">
              (optional)
            </span>
          </label>
          <input
            id="event-end-date"
            type="date"
            min={startDate}
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              if (errors.endDate) {
                setErrors((prev) => ({ ...prev, endDate: null }));
              }
            }}
            className={`${FIELD_CLASS} ${
              errors.endDate
                ? "border-[#E5486D] dark:border-[#F08AB7]"
                : "border-[var(--border-subtle)]"
            }`}
          />
          {errors.endDate && (
            <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
              {errors.endDate}
            </p>
          )}
        </div>
      </div>

      {/* All-day Toggle & Optional Time Range */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/70 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              All-day event
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {isAllDay
                ? "Uses calendar date-only schedule without specific hours."
                : `Timed in your configured timezone (${timezone}).`}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isAllDay}
            aria-label="Toggle all-day event"
            onClick={() => {
              setIsAllDay((prev) => !prev);
              setErrors((prev) => ({
                ...prev,
                startTime: null,
                endTime: null,
              }));
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
              isAllDay
                ? "bg-[var(--accent-blue)]"
                : "bg-[var(--surface-track)] border border-[var(--border-subtle)]"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                isAllDay ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {!isAllDay && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label
                htmlFor="event-start-time"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                Start time <span className="text-[var(--accent-pink)]">*</span>
              </label>
              <input
                id="event-start-time"
                type="time"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  if (errors.startTime || errors.endTime) {
                    setErrors((prev) => ({
                      ...prev,
                      startTime: null,
                      endTime: null,
                    }));
                  }
                }}
                className={`${FIELD_CLASS} py-2 ${
                  errors.startTime
                    ? "border-[#E5486D] dark:border-[#F08AB7]"
                    : "border-[var(--border-subtle)]"
                }`}
              />
              {errors.startTime && (
                <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
                  {errors.startTime}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="event-end-time"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                End time{" "}
                <span className="text-[var(--text-muted)] font-normal">
                  (optional)
                </span>
              </label>
              <input
                id="event-end-time"
                type="time"
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  if (errors.endTime) {
                    setErrors((prev) => ({ ...prev, endTime: null }));
                  }
                }}
                className={`${FIELD_CLASS} py-2 ${
                  errors.endTime
                    ? "border-[#E5486D] dark:border-[#F08AB7]"
                    : "border-[var(--border-subtle)]"
                }`}
              />
              {errors.endTime && (
                <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
                  {errors.endTime}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Associated Subject */}
      <div>
        <label
          htmlFor="event-subject"
          className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
        >
          Associated subject{" "}
          <span className="text-[var(--text-muted)] font-normal">
            (optional)
          </span>
        </label>
        <select
          id="event-subject"
          value={subjectId}
          onChange={(e) => {
            setSubjectId(e.target.value);
            if (errors.subjectId) {
              setErrors((prev) => ({ ...prev, subjectId: null }));
            }
          }}
          className={`${FIELD_CLASS} px-3 ${
            errors.subjectId
              ? "border-[#E5486D] dark:border-[#F08AB7]"
              : "border-[var(--border-subtle)]"
          }`}
        >
          <option value="">No subject linked</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>
        {errors.subjectId && (
          <p className="mt-1 text-xs text-[#E5486D] dark:text-[#F08AB7]">
            {errors.subjectId}
          </p>
        )}
      </div>

      {/* Description */}
      <div>
        <label
          htmlFor="event-description"
          className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
        >
          Description{" "}
          <span className="text-[var(--text-muted)] font-normal">
            (location, instructions, or notes)
          </span>
        </label>
        <textarea
          id="event-description"
          rows={3}
          maxLength={MAX_EVENT_DESCRIPTION_LENGTH}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (errors.description) {
              setErrors((prev) => ({ ...prev, description: null }));
            }
          }}
          placeholder="Exam hall, submission portal URL, meeting room, or reminders..."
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
              : "Creating..."
            : isEditing
            ? "Save Changes"
            : "Create Event"}
        </Button>
      </div>
    </form>
  );
}

export function EventModal() {
  const {
    eventModalState,
    closeEventModal,
    subjects,
    todayKey,
    settings,
    createEvent,
    updateEvent,
  } = useApp();

  const { isOpen, editingEvent, defaultDate, defaultSubjectId } = eventModalState;
  const isEditing = Boolean(editingEvent);

  const handleSave = async (payload) => {
    if (isEditing) {
      await updateEvent(editingEvent.id, payload);
    } else {
      await createEvent(payload);
    }
    closeEventModal();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={closeEventModal}
      title={isEditing ? "Edit Calendar Event" : "Add Important Event"}
      subtitle={
        isEditing
          ? "Update dates, times, category, or notes for this milestone."
          : "Mark an exam, deadline, or important date separate from study tasks."
      }
      maxWidth="max-w-lg"
    >
      <EventForm
        key={`${editingEvent?.id || "new"}-${defaultDate || "today"}-${isOpen}`}
        editingEvent={editingEvent}
        defaultDate={defaultDate}
        defaultSubjectId={defaultSubjectId}
        subjects={subjects}
        todayKey={todayKey}
        timezone={settings.timezone}
        onSave={handleSave}
        onCancel={closeEventModal}
      />
    </Modal>
  );
}
