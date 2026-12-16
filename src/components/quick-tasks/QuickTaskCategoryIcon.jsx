import {
  Bookmark,
  Footprints,
  Phone,
  ShoppingBag,
  User,
  Wallet,
} from "lucide-react";
import { QUICK_TASK_CATEGORIES } from "@/lib/constants";

const ICON_MAP = {
  [QUICK_TASK_CATEGORIES.PERSONAL]: User,
  [QUICK_TASK_CATEGORIES.CALLS]: Phone,
  [QUICK_TASK_CATEGORIES.SHOPPING]: ShoppingBag,
  [QUICK_TASK_CATEGORIES.ERRANDS]: Footprints,
  [QUICK_TASK_CATEGORIES.FINANCE]: Wallet,
  [QUICK_TASK_CATEGORIES.OTHER]: Bookmark,
};

export function QuickTaskCategoryIcon({
  category,
  className = "h-3.5 w-3.5",
}) {
  const Icon = ICON_MAP[category] || User;
  return <Icon className={className} aria-hidden="true" />;
}
