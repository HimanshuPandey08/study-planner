"use client";

import { Check, Info, Monitor, Moon, Sun } from "lucide-react";
import { APP_INFO } from "@/lib/constants";
import { THEME_MODES } from "@/lib/theme-utils";
import { useTheme } from "@/context/ThemeProvider";
import { useApp } from "@/context/AppProvider";
import { Card, CardHeader } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { DailyGoalSettings } from "./DailyGoalSettings";
import { RestDaySettings } from "./RestDaySettings";
import { PreferenceSettings } from "./PreferenceSettings";
import { AccountSettings } from "./AccountSettings";

const APPEARANCE_OPTIONS = [
  {
    value: THEME_MODES.LIGHT,
    label: "Light",
    description: "Bright white cards over a soft off-white canvas.",
    icon: Sun,
    previewBg: "#F7F8FC",
    previewCard: "#FFFFFF",
    previewAccent: "#4F7DF3",
  },
  {
    value: THEME_MODES.DARK,
    label: "Dark",
    description: "Deep slate surfaces designed for comfortable low-light study.",
    icon: Moon,
    previewBg: "#101522",
    previewCard: "#1B2435",
    previewAccent: "#7295FF",
  },
  {
    value: THEME_MODES.SYSTEM,
    label: "System",
    description: "Automatically follows your operating system appearance.",
    icon: Monitor,
    previewBg: "linear-gradient(135deg, #F7F8FC 50%, #101522 50%)",
    previewCard: "linear-gradient(135deg, #FFFFFF 50%, #1B2435 50%)",
    previewAccent: "#6366F1",
  },
];

export function SettingsWorkspace() {
  const { user, settings, todayKey, streakMetrics, updateSettings } = useApp();

  const { themePreference, resolvedTheme, systemTheme, isHydrated, setTheme } =
    useTheme();

  const isDark = resolvedTheme === THEME_MODES.DARK;
  const activeStatusLabel = !isHydrated
    ? "Loading theme..."
    : themePreference === THEME_MODES.SYSTEM
    ? `${isDark ? "Dark" : "Light"} (System)`
    : isDark
    ? "Dark Mode Active"
    : "Light Mode Active";

  const handleSaveSetting = (partial) => {
    updateSettings(partial).catch(() => {
      // AppProvider error banner surfaces persistence failure
    });
  };

  return (
    <div className="max-w-4xl space-y-6">
      <DailyGoalSettings
        dailyTarget={settings.dailyTarget}
        streakMetrics={streakMetrics}
        onChangeTarget={(dailyTarget) => handleSaveSetting({ dailyTarget })}
      />

      <RestDaySettings />

      <PreferenceSettings
        settings={settings}
        todayKey={todayKey}
        onUpdate={handleSaveSetting}
      />

      <AccountSettings key={user?.id || "anon"} />

      {/* Appearance */}
      <Card>
        <CardHeader
          title="Appearance"
          subtitle="Choose Light, Dark, or follow your System color preference (synced with database)"
          action={
            <Badge className="bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25">
              {isDark ? (
                <Moon className="h-3 w-3" />
              ) : (
                <Sun className="h-3 w-3" />
              )}
              {activeStatusLabel}
            </Badge>
          }
        />

        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-3.5"
          role="radiogroup"
          aria-label="Application theme mode"
        >
          {APPEARANCE_OPTIONS.map((option) => {
            const Icon = option.icon;
            const selected = themePreference === option.value;
            const desc =
              option.value === THEME_MODES.SYSTEM && isHydrated
                ? `Matches OS (currently ${
                    systemTheme === THEME_MODES.DARK ? "Dark" : "Light"
                  }).`
                : option.description;

            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setTheme(option.value)}
                className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                  selected
                    ? "border-[var(--accent-blue)] bg-[var(--accent-blue)]/8 ring-1 ring-[var(--accent-blue)]/30"
                    : "border-[var(--border-subtle)] bg-[var(--surface-secondary)]/60 hover:bg-[var(--surface-secondary)] hover:border-[var(--border-hover)]"
                }`}
              >
                {/* Mini Theme Preview */}
                <div
                  className="h-14 rounded-xl border border-[var(--border-subtle)] p-2 flex items-center justify-between mb-3"
                  style={{ background: option.previewBg }}
                  aria-hidden="true"
                >
                  <div
                    className="h-8 w-3/4 rounded-lg shadow-2xs flex items-center gap-1.5 px-2"
                    style={{ background: option.previewCard }}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: option.previewAccent }}
                    />
                    <span className="h-1.5 w-10 rounded-full bg-current opacity-20" />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                    <Icon className="h-4 w-4 text-[var(--accent-blue)]" />
                    {option.label}
                  </span>

                  {selected && (
                    <span className="h-5 w-5 rounded-full bg-[var(--accent-blue)] text-white flex items-center justify-center shrink-0">
                      <Check className="h-3 w-3 stroke-[2.5]" />
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                  {desc}
                </p>
              </button>
            );
          })}
        </div>
      </Card>

      {/* About */}
      <Card>
        <CardHeader
          title="About"
          subtitle="Application and database persistence details"
        />

        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[var(--accent-indigo)]/12 text-[var(--accent-indigo)] flex items-center justify-center shrink-0">
            <Info className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                {APP_INFO.name}
              </h3>
              <Badge>v{APP_INFO.version}</Badge>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-xl">
              {APP_INFO.description}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Multi-user Neon PostgreSQL + Prisma 7 persistence with Better Auth.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
