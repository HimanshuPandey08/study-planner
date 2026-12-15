"use client";

import { useState } from "react";
import { CalendarDays, Coffee, Pencil, Plus, Trash2 } from "lucide-react";
import { diffDays, formatDisplayDate } from "@/lib/date-utils";
import { useApp } from "@/context/AppProvider";
import { Card, CardHeader } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { RestDayModal } from "@/components/rest-days/RestDayModal";

export function RestDaySettings() {
  const {
    restDays,
    todayKey,
    settings,
    createRestDay,
    updateRestDay,
    deleteRestDay,
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRestDay, setEditingRestDay] = useState(null);
  const [cancellingRestDay, setCancellingRestDay] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const activeOrUpcoming = restDays.filter((r) => r.endDate >= todayKey);
  const pastPeriods = restDays.filter((r) => r.endDate < todayKey).reverse();

  const handleSave = async (payload) => {
    if (editingRestDay) {
      await updateRestDay(editingRestDay.id, payload);
    } else {
      await createRestDay(payload);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancellingRestDay || cancelling) return;
    setCancelling(true);
    try {
      await deleteRestDay(cancellingRestDay.id);
      setCancellingRestDay(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title="Scheduled Rest Days"
        subtitle="Protect your streak during breaks without inflating productive-day counts (prospective dates only)"
        action={
          <Button
            size="sm"
            onClick={() => {
              setEditingRestDay(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Schedule Rest
          </Button>
        }
      />

      {activeOrUpcoming.length === 0 ? (
        <EmptyState
          compact
          icon={Coffee}
          title="No upcoming rest periods scheduled"
          description="Schedule a single day, weekend, week, or extended break ahead of time to pause daily targets safely."
        />
      ) : (
        <div className="space-y-2.5">
          {activeOrUpcoming.map((period) => {
            const isSingleDay = period.startDate === period.endDate;
            const daysCount = diffDays(period.endDate, period.startDate) + 1;
            const isActiveNow =
              period.startDate <= todayKey && period.endDate >= todayKey;

            return (
              <div
                key={period.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)] px-3.5 py-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-[var(--accent-purple)]/15 text-[var(--accent-indigo)] flex items-center justify-center shrink-0">
                    <CalendarDays className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {isSingleDay
                          ? formatDisplayDate(period.startDate, settings.dateFormat)
                          : `${formatDisplayDate(
                              period.startDate,
                              settings.dateFormat
                            )} – ${formatDisplayDate(
                              period.endDate,
                              settings.dateFormat
                            )}`}
                      </p>
                      <Badge className="bg-[var(--accent-purple)]/15 text-[var(--accent-indigo)] border-[var(--accent-purple)]/25">
                        {daysCount} day{daysCount === 1 ? "" : "s"}
                      </Badge>
                      {isActiveNow && (
                        <Badge className="bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25">
                          Active Today
                        </Badge>
                      )}
                    </div>
                    {period.reason && (
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">
                        {period.reason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditingRestDay(period);
                      setModalOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="subtleDanger"
                    onClick={() => setCancellingRestDay(period)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Cancel
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pastPeriods.length > 0 && (
        <div className="mt-4 pt-3 border-t border-[var(--border-divider)] space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Past Rest History (Locked)
          </p>
          <div className="flex flex-wrap gap-2">
            {pastPeriods.map((period) => (
              <span
                key={period.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]"
              >
                <Coffee className="h-3 w-3 text-[var(--text-muted)]" />
                {period.startDate === period.endDate
                  ? formatDisplayDate(period.startDate, settings.dateFormat)
                  : `${formatDisplayDate(
                      period.startDate,
                      settings.dateFormat
                    )} – ${formatDisplayDate(period.endDate, settings.dateFormat)}`}
                {period.reason ? ` (${period.reason})` : ""}
              </span>
            ))}
          </div>
        </div>
      )}

      <RestDayModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingRestDay(null);
        }}
        editingRestDay={editingRestDay}
        todayKey={todayKey}
        allRestDays={restDays}
        onSave={handleSave}
      />

      <ConfirmDialog
        isOpen={Boolean(cancellingRestDay)}
        onClose={() => !cancelling && setCancellingRestDay(null)}
        onConfirm={handleConfirmCancel}
        title="Cancel scheduled rest period"
        message={
          cancellingRestDay
            ? `Remove rest schedule for ${formatDisplayDate(
                cancellingRestDay.startDate,
                settings.dateFormat
              )}${
                cancellingRestDay.endDate !== cancellingRestDay.startDate
                  ? ` to ${formatDisplayDate(
                      cancellingRestDay.endDate,
                      settings.dateFormat
                    )}`
                  : ""
              }? Normal daily task targets will apply on these dates.`
            : ""
        }
        confirmLabel={cancelling ? "Cancelling..." : "Cancel Rest Period"}
        cancelLabel="Keep Rest"
        variant="danger"
        confirmDisabled={cancelling}
      />
    </Card>
  );
}
