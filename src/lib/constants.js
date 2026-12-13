export const APP_INFO = {
  name: "Study Planner",
  version: "0.2.0",
  phase: "Phase 2 — Frontend Prototype",
  description:
    "A personal-first study planning workspace for organizing subjects, daily study schedules, tasks, and productivity streaks.",
};

export const PRIORITIES = {
  HIGH: "HIGH",
  MEDIUM: "MEDIUM",
  LOW: "LOW",
};

export const PRIORITY_META = {
  HIGH: {
    label: "High",
    badgeClass:
      "bg-[var(--accent-pink)]/12 text-[var(--accent-pink-text)] border-[var(--accent-pink)]/25",
    dotColor: "#EC78A8",
    rank: 0,
  },
  MEDIUM: {
    label: "Medium",
    badgeClass:
      "bg-[var(--accent-orange)]/12 text-[var(--accent-orange-text)] border-[var(--accent-orange)]/25",
    dotColor: "#F5A623",
    rank: 1,
  },
  LOW: {
    label: "Low",
    badgeClass:
      "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25",
    dotColor: "#4F7DF3",
    rank: 2,
  },
};

export const TASK_STATUS = {
  PENDING: "PENDING",
  COMPLETED: "COMPLETED",
};

export const SUBJECT_COLORS = [
  { name: "Royal Blue", value: "#4F7DF3" },
  { name: "Indigo", value: "#6366F1" },
  { name: "Soft Purple", value: "#A78BFA" },
  { name: "Emerald Green", value: "#34B67A" },
  { name: "Warm Orange", value: "#F5A623" },
  { name: "Rose Pink", value: "#EC78A8" },
  { name: "Amber Gold", value: "#F4C95D" },
  { name: "Sky Teal", value: "#14B8A6" },
];

export const TIMEZONE_OPTIONS = [
  { value: "Asia/Kolkata", label: "Asia/Kolkata (IST, UTC+5:30)" },
  { value: "UTC", label: "UTC (Coordinated Universal Time)" },
  { value: "Europe/London", label: "Europe/London (GMT/BST)" },
  { value: "America/New_York", label: "America/New_York (EST/EDT)" },
  { value: "Asia/Tokyo", label: "Asia/Tokyo (JST, UTC+9:00)" },
];

export const DATE_FORMAT_OPTIONS = [
  { value: "MMM D, YYYY", label: "Dec 13, 2026" },
  { value: "DD/MM/YYYY", label: "13/12/2026" },
  { value: "MM/DD/YYYY", label: "12/13/2026" },
  { value: "YYYY-MM-DD", label: "2026-12-13" },
];

export const START_OF_WEEK_OPTIONS = [
  { value: "MONDAY", label: "Monday" },
  { value: "SUNDAY", label: "Sunday" },
];

export const ANALYTICS_RANGES = [
  { value: "7d", label: "Last 7 days", days: 7 },
  { value: "30d", label: "Last 30 days", days: 30 },
  { value: "90d", label: "Last 90 days", days: 90 },
  { value: "all", label: "All time", days: null },
];

export const DEFAULT_ANCHOR_DATE = "2026-12-13";
export const DEFAULT_DAILY_TARGET = 3;
export const DEFAULT_TIMEZONE = "Asia/Kolkata";
