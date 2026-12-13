"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  THEME_MODES,
  THEME_STORAGE_KEY,
  applyThemeToDocument,
  getSystemResolvedTheme,
  isValidThemePreference,
  readStoredThemePreference,
  resolveTheme,
  saveThemePreference,
} from "@/lib/theme-utils";

const SERVER_THEME_SNAPSHOT = {
  themePreference: THEME_MODES.SYSTEM,
  systemTheme: THEME_MODES.LIGHT,
  resolvedTheme: THEME_MODES.LIGHT,
  isHydrated: false,
};

let clientThemeState = null;
const themeListeners = new Set();

function emitThemeChange() {
  for (const listener of themeListeners) {
    listener();
  }
}

function subscribeTheme(listener) {
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
}

function getServerThemeSnapshot() {
  return SERVER_THEME_SNAPSHOT;
}

function getClientThemeSnapshot() {
  if (!clientThemeState) {
    const themePreference = readStoredThemePreference();
    const systemTheme = getSystemResolvedTheme();
    const resolvedTheme = resolveTheme(themePreference, systemTheme);
    clientThemeState = {
      themePreference,
      systemTheme,
      resolvedTheme,
      isHydrated: true,
    };
  }
  return clientThemeState;
}

function setClientThemeSnapshot(nextPreference, nextSystemTheme, animate) {
  const prev = getClientThemeSnapshot();
  const resolvedTheme = resolveTheme(nextPreference, nextSystemTheme);
  if (
    prev.themePreference === nextPreference &&
    prev.systemTheme === nextSystemTheme &&
    prev.resolvedTheme === resolvedTheme
  ) {
    return;
  }

  clientThemeState = {
    themePreference: nextPreference,
    systemTheme: nextSystemTheme,
    resolvedTheme,
    isHydrated: true,
  };
  applyThemeToDocument(resolvedTheme, nextPreference, { animate });
  emitThemeChange();
}

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const state = useSyncExternalStore(
    subscribeTheme,
    getClientThemeSnapshot,
    getServerThemeSnapshot
  );

  useEffect(() => {
    // Ensure DOM attributes stay synchronized after hydration
    const current = getClientThemeSnapshot();
    applyThemeToDocument(current.resolvedTheme, current.themePreference, {
      animate: false,
    });

    const mediaQuery =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;

    const handleMediaChange = (e) => {
      const nextSystem = e.matches ? THEME_MODES.DARK : THEME_MODES.LIGHT;
      const latest = getClientThemeSnapshot();
      setClientThemeSnapshot(
        latest.themePreference,
        nextSystem,
        latest.themePreference === THEME_MODES.SYSTEM
      );
    };

    const handleStorage = (e) => {
      if (e.key !== THEME_STORAGE_KEY && e.key !== null) return;
      const nextPref = isValidThemePreference(e.newValue)
        ? e.newValue
        : readStoredThemePreference();
      setClientThemeSnapshot(nextPref, getSystemResolvedTheme(), true);
    };

    if (mediaQuery) {
      if (typeof mediaQuery.addEventListener === "function") {
        mediaQuery.addEventListener("change", handleMediaChange);
      } else if (typeof mediaQuery.addListener === "function") {
        mediaQuery.addListener(handleMediaChange);
      }
    }

    window.addEventListener("storage", handleStorage);

    return () => {
      if (mediaQuery) {
        if (typeof mediaQuery.removeEventListener === "function") {
          mediaQuery.removeEventListener("change", handleMediaChange);
        } else if (typeof mediaQuery.removeListener === "function") {
          mediaQuery.removeListener(handleMediaChange);
        }
      }
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const setTheme = useCallback((nextPreference) => {
    if (!isValidThemePreference(nextPreference)) return;
    saveThemePreference(nextPreference);
    setClientThemeSnapshot(nextPreference, getSystemResolvedTheme(), true);
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      isDark: state.resolvedTheme === THEME_MODES.DARK,
      setTheme,
    }),
    [state, setTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
