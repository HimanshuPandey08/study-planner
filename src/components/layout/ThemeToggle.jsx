"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { THEME_MODES } from "@/lib/theme-utils";
import { useTheme } from "@/context/ThemeProvider";

const OPTIONS = [
  {
    value: THEME_MODES.LIGHT,
    label: "Light",
    description: "Clean bright surfaces",
    icon: Sun,
  },
  {
    value: THEME_MODES.DARK,
    label: "Dark",
    description: "Low-glare slate surfaces",
    icon: Moon,
  },
  {
    value: THEME_MODES.SYSTEM,
    label: "System",
    description: "Match OS appearance",
    icon: Monitor,
  },
];

export function ThemeToggle() {
  const { themePreference, resolvedTheme, systemTheme, isHydrated, setTheme } =
    useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const isDark = resolvedTheme === THEME_MODES.DARK;
  const activeLabel =
    themePreference === THEME_MODES.SYSTEM
      ? "Auto"
      : themePreference === THEME_MODES.DARK
      ? "Dark"
      : "Light";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label={`Theme preference: ${activeLabel}. Open theme menu`}
        title={`Theme: ${activeLabel}`}
        className="inline-flex items-center gap-2 h-10 px-2.5 sm:px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-secondary)] text-[var(--text-primary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]/50"
      >
        <span className="relative h-4 w-4 flex items-center justify-center">
          <Sun
            className={`h-4 w-4 text-[var(--accent-orange)] absolute transition-all duration-350 ease-out ${
              isDark
                ? "opacity-0 scale-50 rotate-90"
                : "opacity-100 scale-100 rotate-0"
            }`}
          />
          <Moon
            className={`h-4 w-4 text-[var(--accent-blue)] absolute transition-all duration-350 ease-out ${
              isDark
                ? "opacity-100 scale-100 rotate-0"
                : "opacity-0 scale-50 -rotate-90"
            }`}
          />
        </span>

        <span className="hidden md:inline text-xs font-medium text-[var(--text-secondary)]">
          {isHydrated ? activeLabel : "Theme"}
        </span>
      </button>

      {menuOpen && (
        <div
          role="menu"
          aria-label="Select theme mode"
          className="absolute right-0 mt-2 w-56 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-lg p-1.5 z-50 origin-top-right animate-[fadeIn_140ms_ease-out]"
        >
          <div className="px-2.5 py-1.5 border-b border-[var(--border-divider)] mb-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Appearance
            </p>
          </div>

          {OPTIONS.map((option) => {
            const Icon = option.icon;
            const selected = themePreference === option.value;
            const desc =
              option.value === THEME_MODES.SYSTEM
                ? `OS: ${systemTheme === THEME_MODES.DARK ? "Dark" : "Light"}`
                : option.description;

            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setTheme(option.value);
                  setMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                  selected
                    ? "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)]"
                    : "text-[var(--text-primary)] hover:bg-[var(--surface-secondary)]"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${
                      selected
                        ? "bg-[var(--accent-blue)] text-white"
                        : "bg-[var(--surface-secondary)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold leading-tight">
                      {option.label}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      {desc}
                    </p>
                  </div>
                </div>

                {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
