"use client";

import { Calendar, Globe, LayoutGrid } from "lucide-react";
import {
  DATE_FORMAT_OPTIONS,
  START_OF_WEEK_OPTIONS,
  TIMEZONE_OPTIONS,
} from "@/lib/constants";
import { formatDisplayDate } from "@/lib/date-utils";
import { Card, CardHeader } from "@/components/common/Card";

export function PreferenceSettings({ settings, todayKey, onUpdate }) {
  return (
    <Card>
      <CardHeader
        title="Calendar & Display Preferences"
        subtitle="Customize how weeks, dates, and local timezones behave across the planner"
      />

      <div className="space-y-4">
        {/* Start of week */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 border-b border-[#F1F4FA]">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#F7F8FC] border border-[#E9ECF3] text-[#788197] flex items-center justify-center shrink-0">
              <LayoutGrid className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-medium text-[#202538]">
                Start of week
              </p>
              <p className="text-xs text-[#788197]">
                Controls Month, Week, and Activity Heatmap alignment.
              </p>
            </div>
          </div>

          <div
            className="inline-flex items-center p-1 rounded-xl bg-[#F7F8FC] border border-[#E9ECF3] shrink-0 self-start sm:self-center"
            role="radiogroup"
            aria-label="Start of week"
          >
            {START_OF_WEEK_OPTIONS.map((opt) => {
              const active = settings.startOfWeek === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdate({ startOfWeek: opt.value })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-white text-[#4F7DF3] shadow-2xs border border-[#E9ECF3]"
                      : "text-[#788197] hover:text-[#202538]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Date Display Format */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 border-b border-[#F1F4FA]">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#F7F8FC] border border-[#E9ECF3] text-[#788197] flex items-center justify-center shrink-0">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <label
                htmlFor="pref-date-format"
                className="text-sm font-medium text-[#202538] block"
              >
                Date display format
              </label>
              <p className="text-xs text-[#788197]">
                Preview:{" "}
                <span className="font-medium text-[#202538]">
                  {formatDisplayDate(todayKey, settings.dateFormat)}
                </span>
              </p>
            </div>
          </div>

          <select
            id="pref-date-format"
            value={settings.dateFormat}
            onChange={(e) => onUpdate({ dateFormat: e.target.value })}
            className="h-9 rounded-xl border border-[#E9ECF3] bg-white px-3 text-xs font-medium text-[#202538] focus:outline-none focus:ring-2 focus:ring-[#4F7DF3]/30 shrink-0"
          >
            {DATE_FORMAT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.value} ({opt.label})
              </option>
            ))}
          </select>
        </div>

        {/* Timezone */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#F7F8FC] border border-[#E9ECF3] text-[#788197] flex items-center justify-center shrink-0">
              <Globe className="h-4 w-4" />
            </div>
            <div>
              <label
                htmlFor="pref-timezone"
                className="text-sm font-medium text-[#202538] block"
              >
                Timezone
              </label>
              <p className="text-xs text-[#788197]">
                Used for local calendar dates, greetings, and completion streaks.
              </p>
            </div>
          </div>

          <select
            id="pref-timezone"
            value={settings.timezone}
            onChange={(e) => onUpdate({ timezone: e.target.value })}
            className="h-9 rounded-xl border border-[#E9ECF3] bg-white px-3 text-xs font-medium text-[#202538] focus:outline-none focus:ring-2 focus:ring-[#4F7DF3]/30 shrink-0"
          >
            {TIMEZONE_OPTIONS.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </Card>
  );
}
