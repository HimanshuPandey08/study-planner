"use client";

import { useEffect, useRef, useState } from "react";
import {
  CalendarPlus,
  ChevronDown,
  ListChecks,
  ListPlus,
  Plus,
} from "lucide-react";

export function DateActionMenu({
  dateKey,
  onAddTask,
  onAddQuickTask,
  onAddEvent,
  label = "Add",
  compact = false,
  align = "right",
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  return (
    <div className="relative inline-block" ref={containerRef}>
      {compact ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpen((prev) => !prev);
          }}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`Add item on ${dateKey}`}
          className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent-blue)] hover:bg-[var(--accent-blue)]/12 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={open}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white px-3.5 py-2 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{label}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-85" />
        </button>
      )}

      {open && (
        <div
          role="menu"
          aria-label={`Schedule actions for ${dateKey}`}
          className={`absolute ${
            align === "left" ? "left-0" : "right-0"
          } mt-1.5 w-48 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-lg p-1.5 z-30 animate-[fadeIn_120ms_ease-out]`}
        >
          <button
            type="button"
            role="menuitem"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
              onAddTask(dateKey);
            }}
            className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
          >
            <ListPlus className="h-4 w-4 text-[var(--accent-blue)] shrink-0" />
            <span>Add Study Task</span>
          </button>

          {onAddQuickTask && (
            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                onAddQuickTask(dateKey);
              }}
              className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
            >
              <ListChecks className="h-4 w-4 text-[var(--accent-orange)] shrink-0" />
              <span>Add Quick Task</span>
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
              onAddEvent(dateKey);
            }}
            className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
          >
            <CalendarPlus className="h-4 w-4 text-[var(--accent-indigo)] shrink-0" />
            <span>Add Important Event</span>
          </button>
        </div>
      )}
    </div>
  );
}
