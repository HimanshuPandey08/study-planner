import {
  BarChart3,
  BookOpen,
  CalendarDays,
  LayoutDashboard,
  ListChecks,
  Settings,
  Sparkles,
} from "lucide-react";

export const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Dashboard",
    title: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    href: "/planner",
    label: "Study Planner",
    title: "Study Planner",
    icon: CalendarDays,
  },
  {
    href: "/subjects",
    label: "Subjects",
    title: "Subjects",
    icon: BookOpen,
  },
  {
    href: "/quick-tasks",
    label: "Quick Tasks",
    title: "Quick Tasks",
    icon: ListChecks,
  },
  {
    href: "/notes",
    label: "AI Notes",
    title: "AI Notes Studio",
    icon: Sparkles,
  },
  {
    href: "/analytics",
    label: "Streaks & Statistics",
    title: "Streaks & Statistics",
    icon: BarChart3,
  },
  {
    href: "/settings",
    label: "Settings",
    title: "Settings",
    icon: Settings,
  },
];

export function getPageTitleForPath(pathname) {
  const match = NAV_ITEMS.find((item) =>
    item.href === "/dashboard"
      ? pathname === "/dashboard" || pathname.startsWith("/dashboard/")
      : pathname.startsWith(item.href)
  );
  return match ? match.title : "Study Planner";
}
