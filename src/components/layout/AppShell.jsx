"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw, X } from "lucide-react";
import { useApp } from "@/context/AppProvider";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { MobileNavigation } from "./MobileNavigation";
import { TaskModal } from "@/components/tasks/TaskModal";
import { EventModal } from "@/components/events/EventModal";
import { EventDetailsModal } from "@/components/events/EventDetailsModal";
import { QuickTaskModal } from "@/components/quick-tasks/QuickTaskModal";
import { QuickTaskDetailsModal } from "@/components/quick-tasks/QuickTaskDetailsModal";
import { SpeederLoader } from "@/components/common/SpeederLoader";

export function AppShell({ children }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { error, clearError, reloadData, isLoading, toasts, dismissToast } =
    useApp();

  return (
    <div className="min-h-screen flex bg-[var(--background)] text-[var(--text-primary)]">
      <Sidebar />
      <MobileNavigation
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header onOpenMobileNav={() => setMobileNavOpen(true)} />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5486D]/35 bg-[#E5486D]/10 px-4 py-3 text-xs sm:text-sm text-[#C84B7F] dark:text-[#F7A6CA]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="break-words">{error}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={reloadData}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${isLoading ? "animate-spin" : ""}`}
                  />
                  Retry
                </button>
                <button
                  type="button"
                  onClick={clearError}
                  aria-label="Dismiss error"
                  className="p-1 rounded-lg hover:bg-[var(--surface)]/60 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {isLoading ? (
            <SpeederLoader label="Loading your study workspace..." />
          ) : (
            children
          )}
        </main>
      </div>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          aria-label="Notifications"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-auto pointer-events-none"
        >
          {toasts.map((toast) => {
            const isError = toast.type === "error";
            return (
              <div
                key={toast.id}
                role="status"
                className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium shadow-lg animate-[fadeIn_160ms_ease-out] ${
                  isError
                    ? "bg-[var(--surface)] border-[#E5486D]/40 text-[#C84B7F] dark:text-[#F7A6CA]"
                    : "bg-[var(--surface)] border-[var(--accent-green)]/40 text-[var(--text-primary)]"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isError ? (
                    <AlertCircle className="h-4 w-4 text-[#E5486D] dark:text-[#F08AB7] shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-[var(--accent-green)] shrink-0" />
                  )}
                  <span className="truncate">{toast.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <TaskModal />
      <EventModal />
      <EventDetailsModal />
      <QuickTaskModal />
      <QuickTaskDetailsModal />
    </div>
  );
}
