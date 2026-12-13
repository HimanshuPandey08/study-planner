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

  const presets = [
    { label: "Today", date: todayKey },
    { label: "Tomorrow", date: addDays(todayKey, 1) },
    { label: "In 3 days", date: addDays(todayKey, 3) },
    { label: "Next week", date: addDays(todayKey, 7) },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValidDateKey(targetDate)) {
      setError("Please select a valid date.");
      return;
    }
    onConfirm(targetDate);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl bg-[#F7F8FC] border border-[#E9ECF3] p-3">
        <p className="text-xs text-[#788197]">Task to reschedule</p>
        <p className="text-sm font-semibold text-[#202538] mt-0.5">
          {task.title}
        </p>
        <p className="text-xs text-[#788197] mt-1">
          Currently scheduled:{" "}
          <span className="font-medium text-[#202538]">
            {formatDisplayDate(task.scheduledDate, dateFormat)}
          </span>
        </p>
      </div>

      <div>
        <span className="block text-xs font-semibold text-[#202538] mb-2">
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
                  ? "bg-[#4F7DF3]/10 text-[#4F7DF3] border-[#4F7DF3]/40"
                  : "bg-white text-[#788197] border-[#E9ECF3] hover:bg-[#F7F8FC] hover:text-[#202538]"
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
          className="block text-xs font-semibold text-[#202538] mb-1.5"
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
          className="w-full rounded-xl border border-[#E9ECF3] px-3.5 py-2.5 text-sm text-[#202538] bg-white focus:outline-none focus:ring-2 focus:ring-[#4F7DF3]/30"
        />
        {error && <p className="mt-1 text-xs text-[#E5486D]">{error}</p>}
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          <CalendarArrowUp className="h-4 w-4" />
          Move Task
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
          onConfirm={(newDate) => {
            onConfirm(task.id, newDate);
            onClose();
          }}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}
