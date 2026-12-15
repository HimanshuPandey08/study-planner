"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { GraduationCap, LogOut, User } from "lucide-react";
import { APP_INFO } from "@/lib/constants";
import { authClient } from "@/lib/auth-client";
import { useApp } from "@/context/AppProvider";
import { NAV_ITEMS } from "./nav-items";

export function SidebarNavContent({ onNavigate }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, notify } = useApp();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            onNavigate?.();
            router.replace("/");
            router.refresh();
          },
        },
      });
    } catch {
      notify("Unable to sign out right now. Please try again.", "error");
      setSigningOut(false);
    }
  };

  const displayHandle = user?.displayUsername
    ? `@${user.displayUsername}`
    : user?.email || "Study Account";

  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand Logo */}
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-3 px-4 py-5 border-b border-[var(--border-subtle)]"
        >
          <div className="h-9 w-9 rounded-xl bg-[var(--accent-blue)] text-white flex items-center justify-center shadow-xs shrink-0">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[var(--text-primary)] tracking-tight truncate">
              {APP_INFO.name}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)] truncate">
              Personal Workspace
            </p>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)]"
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive
                      ? "text-[var(--accent-blue)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Authenticated Account Summary, Logout & Version */}
      <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
        <Link
          href="/settings#account"
          onClick={onNavigate}
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)] hover:border-[var(--border-hover)] transition-colors"
        >
          <div className="h-8 w-8 rounded-full bg-[var(--accent-indigo)]/15 text-[var(--accent-indigo)] flex items-center justify-center shrink-0">
            <User className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
              {user?.name || "Study Account"}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)] truncate">
              {displayHandle}
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          disabled={signingOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-secondary)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-pink-text)] transition-colors cursor-pointer disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        </button>

        <div className="flex items-center justify-between px-2 text-[11px] text-[var(--text-muted)]">
          <span>{APP_INFO.name}</span>
          <span>v{APP_INFO.version}</span>
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden lg:flex lg:w-[252px] lg:shrink-0 lg:flex-col bg-[var(--sidebar-bg)] border-r border-[var(--border-subtle)] sticky top-0 h-screen">
      <SidebarNavContent />
    </aside>
  );
}
