"use client";

import { useState } from "react";
import { Info, Palette, RotateCcw, Sun } from "lucide-react";
import { APP_INFO } from "@/lib/constants";
import { useApp } from "@/context/AppProvider";
import { Card, CardHeader } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DailyGoalSettings } from "./DailyGoalSettings";
import { PreferenceSettings } from "./PreferenceSettings";

const THEME_SWATCHES = [
  { label: "Primary Blue", hex: "#4F7DF3" },
  { label: "Indigo", hex: "#6366F1" },
  { label: "Purple", hex: "#A78BFA" },
  { label: "Green", hex: "#34B67A" },
  { label: "Orange", hex: "#F5A623" },
  { label: "Pink", hex: "#EC78A8" },
];

export function SettingsWorkspace() {
  const {
    settings,
    todayKey,
    streakMetrics,
    updateSettings,
    resetSampleData,
  } = useApp();

  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  return (
    <div className="max-w-4xl space-y-6">
      <DailyGoalSettings
        dailyTarget={settings.dailyTarget}
        streakMetrics={streakMetrics}
        onChangeTarget={(dailyTarget) => updateSettings({ dailyTarget })}
      />

      <PreferenceSettings
        settings={settings}
        todayKey={todayKey}
        onUpdate={updateSettings}
      />

      {/* Appearance */}
      <Card>
        <CardHeader
          title="Appearance"
          subtitle="Visual theme and color system information"
          action={
            <Badge className="bg-[#4F7DF3]/10 text-[#4F7DF3] border-[#4F7DF3]/25">
              <Sun className="h-3 w-3" />
              Light Mode Active
            </Badge>
          }
        />

        <div className="rounded-xl bg-[#F7F8FC] border border-[#E9ECF3] p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-xl bg-white border border-[#E9ECF3] text-[#4F7DF3] flex items-center justify-center shrink-0">
              <Palette className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#202538]">
                Mixed Light Workspace Theme
              </p>
              <p className="text-xs text-[#788197] mt-0.5 leading-relaxed">
                Clean white surfaces (#FFFFFF) over a soft slate-tinted canvas
                (#F7F8FC) paired with consistent colorful semantic accents.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {THEME_SWATCHES.map((swatch) => (
              <div
                key={swatch.hex}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#E9ECF3] text-[11px] text-[#202538]"
              >
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: swatch.hex }}
                />
                <span>{swatch.label}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* About */}
      <Card>
        <CardHeader
          title="About"
          subtitle="Application and prototype environment details"
        />

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#6366F1]/12 text-[#6366F1] flex items-center justify-center shrink-0">
              <Info className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-[#202538]">
                  {APP_INFO.name}
                </h3>
                <Badge>v{APP_INFO.version}</Badge>
              </div>
              <p className="text-xs text-[#788197] leading-relaxed max-w-xl">
                {APP_INFO.description}
              </p>
              <p className="text-[11px] text-[#A0A7B5]">
                {APP_INFO.phase} • Changes are stored in-memory for this
                session.
              </p>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setResetDialogOpen(true)}
            className="shrink-0 self-start"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Sample Data
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={resetDialogOpen}
        onClose={() => setResetDialogOpen(false)}
        onConfirm={() => {
          resetSampleData();
          setResetDialogOpen(false);
        }}
        title="Reset sample data"
        message="This will restore the initial sample tasks, subjects, and default settings for this session. Any unsaved changes you made will be replaced."
        confirmLabel="Reset Data"
        cancelLabel="Cancel"
        variant="danger"
      />
    </div>
  );
}
