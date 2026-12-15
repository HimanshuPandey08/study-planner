import {
  Briefcase,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  Heart,
  Landmark,
  Users,
} from "lucide-react";
import { EVENT_CATEGORIES } from "@/lib/constants";

const ICON_BY_CATEGORY = {
  [EVENT_CATEGORIES.EXAM]: GraduationCap,
  [EVENT_CATEGORIES.ASSIGNMENT_DEADLINE]: ClipboardList,
  [EVENT_CATEGORIES.PROJECT_DEADLINE]: Briefcase,
  [EVENT_CATEGORIES.COLLEGE_EVENT]: Landmark,
  [EVENT_CATEGORIES.PERSONAL]: Heart,
  [EVENT_CATEGORIES.MEETING]: Users,
  [EVENT_CATEGORIES.OTHER]: CalendarDays,
};

export function EventCategoryIcon({ category, className = "h-3.5 w-3.5" }) {
  const Icon = ICON_BY_CATEGORY[category] || CalendarDays;
  return <Icon className={className} aria-hidden="true" />;
}
