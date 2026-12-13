"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, User } from "lucide-react";
import { APP_INFO } from "@/lib/constants";
import { NAV_ITEMS } from "./nav-items";

export function SidebarNavContent({ onNavigate }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand Logo */}
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-3 px-4 py-5 border-b border-[#E9ECF3]"
        >
          <div className="h-9 w-9 rounded-xl bg-[#4F7DF3] text-white flex items-center justify-center shadow-xs shrink-0">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#202538] tracking-tight truncate">
              {APP_INFO.name}
            </p>
            <p className="text-[11px] text-[#788197] truncate">
              Personal Workspace
            </p>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-[#4F7DF3]/10 text-[#4F7DF3]"
                    : "text-[#788197] hover:text-[#202538] hover:bg-[#F7F8FC]"
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive ? "text-[#4F7DF3]" : "text-[#788197]"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile Placeholder & Version */}
      <div className="p-3 border-t border-[#E9ECF3] space-y-2.5">
        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#E9ECF3]">
          <div className="h-8 w-8 rounded-full bg-[#6366F1]/12 text-[#6366F1] flex items-center justify-center shrink-0">
            <User className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#202538] truncate">
              Personal Planner
            </p>
            <p className="text-[11px] text-[#788197] truncate">
              Local Study Mode
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between px-2 text-[11px] text-[#A0A7B5]">
          <span>{APP_INFO.name}</span>
          <span>v{APP_INFO.version}</span>
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden lg:flex lg:w-[252px] lg:shrink-0 lg:flex-col bg-white border-r border-[#E9ECF3] sticky top-0 h-screen">
      <SidebarNavContent />
    </aside>
  );
}
