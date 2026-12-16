export const APP_INFO = {
  name: "Study Planner",
  version: "1.0.0",
  phase: "Multi-User Workspace",
  description:
    "A personal-first, multi-user study planning workspace for organizing subjects, daily study schedules, tasks, and productivity streaks.",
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

export const EVENT_CATEGORIES = {
  EXAM: "EXAM",
  ASSIGNMENT_DEADLINE: "ASSIGNMENT_DEADLINE",
  PROJECT_DEADLINE: "PROJECT_DEADLINE",
  COLLEGE_EVENT: "COLLEGE_EVENT",
  PERSONAL: "PERSONAL",
  MEETING: "MEETING",
  OTHER: "OTHER",
};

export const EVENT_STATUS = {
  PENDING: "PENDING",
  COMPLETED: "COMPLETED",
};

export const EVENT_CATEGORY_META = {
  EXAM: {
    value: "EXAM",
    label: "Exam",
    dotColor: "#E5486D",
    badgeClass:
      "bg-[#E5486D]/12 text-[#C92A4E] dark:text-[#FF8FA3] border-[#E5486D]/28",
    pillClass:
      "bg-[#E5486D]/10 text-[#C92A4E] dark:text-[#FF8FA3] border-[#E5486D]/30",
    actionable: false,
    supportsOverdue: false,
  },
  ASSIGNMENT_DEADLINE: {
    value: "ASSIGNMENT_DEADLINE",
    label: "Assignment Deadline",
    dotColor: "#F5A623",
    badgeClass:
      "bg-[var(--accent-orange)]/12 text-[var(--accent-orange-text)] border-[var(--accent-orange)]/28",
    pillClass:
      "bg-[var(--accent-orange)]/10 text-[var(--accent-orange-text)] border-[var(--accent-orange)]/30",
    actionable: true,
    supportsOverdue: true,
  },
  PROJECT_DEADLINE: {
    value: "PROJECT_DEADLINE",
    label: "Project Deadline",
    dotColor: "#A78BFA",
    badgeClass:
      "bg-[var(--accent-purple)]/14 text-[#6D28D9] dark:text-[#C4B5FD] border-[var(--accent-purple)]/30",
    pillClass:
      "bg-[var(--accent-purple)]/12 text-[#6D28D9] dark:text-[#C4B5FD] border-[var(--accent-purple)]/32",
    actionable: true,
    supportsOverdue: true,
  },
  COLLEGE_EVENT: {
    value: "COLLEGE_EVENT",
    label: "College Event",
    dotColor: "#4F7DF3",
    badgeClass:
      "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/28",
    pillClass:
      "bg-[var(--accent-blue)]/10 text-[var(--accent-blue)] border-[var(--accent-blue)]/30",
    actionable: true,
    supportsOverdue: false,
  },
  PERSONAL: {
    value: "PERSONAL",
    label: "Personal",
    dotColor: "#EC78A8",
    badgeClass:
      "bg-[var(--accent-pink)]/12 text-[var(--accent-pink-text)] border-[var(--accent-pink)]/28",
    pillClass:
      "bg-[var(--accent-pink)]/10 text-[var(--accent-pink-text)] border-[var(--accent-pink)]/30",
    actionable: false,
    supportsOverdue: false,
  },
  MEETING: {
    value: "MEETING",
    label: "Meeting",
    dotColor: "#14B8A6",
    badgeClass:
      "bg-[#14B8A6]/12 text-[#0F766E] dark:text-[#5EEAD4] border-[#14B8A6]/28",
    pillClass:
      "bg-[#14B8A6]/10 text-[#0F766E] dark:text-[#5EEAD4] border-[#14B8A6]/30",
    actionable: true,
    supportsOverdue: false,
  },
  OTHER: {
    value: "OTHER",
    label: "Other",
    dotColor: "#64748B",
    badgeClass:
      "bg-[#64748B]/12 text-[#475569] dark:text-[#CBD5E1] border-[#64748B]/28",
    pillClass:
      "bg-[#64748B]/10 text-[#475569] dark:text-[#CBD5E1] border-[#64748B]/30",
    actionable: false,
    supportsOverdue: false,
  },
};

export const EVENT_CATEGORY_OPTIONS = Object.values(EVENT_CATEGORY_META);

export const QUICK_TASK_CATEGORIES = {
  PERSONAL: "PERSONAL",
  CALLS: "CALLS",
  SHOPPING: "SHOPPING",
  ERRANDS: "ERRANDS",
  FINANCE: "FINANCE",
  OTHER: "OTHER",
};

export const QUICK_TASK_STATUS = {
  PENDING: "PENDING",
  COMPLETED: "COMPLETED",
};

export const QUICK_TASK_CATEGORY_META = {
  PERSONAL: {
    value: "PERSONAL",
    label: "Personal",
    dotColor: "#4F7DF3",
    badgeClass:
      "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25",
  },
  CALLS: {
    value: "CALLS",
    label: "Calls",
    dotColor: "#14B8A6",
    badgeClass:
      "bg-[#14B8A6]/12 text-[#0F766E] dark:text-[#5EEAD4] border-[#14B8A6]/28",
  },
  SHOPPING: {
    value: "SHOPPING",
    label: "Shopping",
    dotColor: "#EC78A8",
    badgeClass:
      "bg-[var(--accent-pink)]/12 text-[var(--accent-pink-text)] border-[var(--accent-pink)]/25",
  },
  ERRANDS: {
    value: "ERRANDS",
    label: "Errands",
    dotColor: "#A78BFA",
    badgeClass:
      "bg-[var(--accent-purple)]/14 text-[#6D28D9] dark:text-[#C4B5FD] border-[var(--accent-purple)]/28",
  },
  FINANCE: {
    value: "FINANCE",
    label: "Finance",
    dotColor: "#34B67A",
    badgeClass:
      "bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25",
  },
  OTHER: {
    value: "OTHER",
    label: "Other",
    dotColor: "#64748B",
    badgeClass:
      "bg-[#64748B]/12 text-[#475569] dark:text-[#CBD5E1] border-[#64748B]/28",
  },
};

export const QUICK_TASK_CATEGORY_OPTIONS = Object.values(
  QUICK_TASK_CATEGORY_META
);

export const QUICK_TASK_PRIORITY_META = {
  HIGH: {
    label: "High",
    badgeClass:
      "bg-[#E5486D]/12 text-[#C92A4E] dark:text-[#FF8FA3] border-[#E5486D]/28",
    dotColor: "#E5486D",
    rank: 0,
  },
  MEDIUM: {
    label: "Medium",
    badgeClass:
      "bg-[var(--accent-orange)]/12 text-[var(--accent-orange-text)] border-[var(--accent-orange)]/28",
    dotColor: "#F5A623",
    rank: 1,
  },
  LOW: {
    label: "Low",
    badgeClass:
      "bg-[#64748B]/12 text-[#475569] dark:text-[#CBD5E1] border-[#64748B]/28",
    dotColor: "#64748B",
    rank: 2,
  },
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

export const DEFAULT_DAILY_TARGET = 3;
export const DEFAULT_TIMEZONE = "Asia/Kolkata";
