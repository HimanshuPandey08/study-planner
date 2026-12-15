"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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

const SERVER_SNAPSHOTS = {
  [THEME_MODES.LIGHT]: {
    themePreference: THEME_MODES.LIGHT,
    systemTheme: THEME_MODES.LIGHT,
    resolvedTheme: THEME_MODES.LIGHT,
    isHydrated: false,
  },
  [THEME_MODES.DARK]: {
    themePreference: THEME_MODES.DARK,
    systemTheme: THEME_MODES.LIGHT,
    resolvedTheme: THEME_MODES.DARK,
    isHydrated: false,
  },
  [THEME_MODES.SYSTEM]: {
    themePreference: THEME_MODES.SYSTEM,
    systemTheme: THEME_MODES.LIGHT,
    resolvedTheme: THEME_MODES.LIGHT,
    isHydrated: false,
  },
};

let clientSnapshot = null;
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

function normalizePreference(value) {
  return isValidThemePreference(value) ? value : THEME_MODES.SYSTEM;
}

function getServerSnapshotFor(initialTheme) {
  return SERVER_SNAPSHOTS[normalizePreference(initialTheme)];
}

function getClientSnapshotFor(initialTheme) {
  // Keep initial client hydration render identical to server HTML until useEffect reconciles
  if (!clientSnapshot) {
    return getServerSnapshotFor(initialTheme);
  }
  return clientSnapshot;
}

function updateClientTheme(nextPreference, nextSystemTheme, animate) {
  const resolvedTheme = resolveTheme(nextPreference, nextSystemTheme);
  if (
    clientSnapshot &&
    clientSnapshot.themePreference === nextPreference &&
    clientSnapshot.systemTheme === nextSystemTheme &&
    clientSnapshot.resolvedTheme === resolvedTheme &&
    clientSnapshot.isHydrated
  ) {
    return;
  }

  clientSnapshot = {
    themePreference: nextPreference,
    systemTheme: nextSystemTheme,
    resolvedTheme,
    isHydrated: true,
  };
  applyThemeToDocument(resolvedTheme, nextPreference, { animate });
  emitThemeChange();
}

const ThemeContext = createContext(null);

export function ThemeProvider({ children, initialTheme = null }) {
  const serverSyncEnabledRef = useRef(false);

  const getServerSnapshot = useCallback(
    () => getServerSnapshotFor(initialTheme),
    [initialTheme]
  );

  const getClientSnapshot = useCallback(
    () => getClientSnapshotFor(initialTheme),
    [initialTheme]
  );

  const state = useSyncExternalStore(
    subscribeTheme,
    getClientSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    const systemTheme = getSystemResolvedTheme();
    const effectivePreference = isValidThemePreference(initialTheme)
      ? initialTheme
      : readStoredThemePreference();

    saveThemePreference(effectivePreference);
    updateClientTheme(effectivePreference, systemTheme, false);

    const mediaQuery =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;

    const handleMediaChange = (e) => {
      const nextSystem = e.matches ? THEME_MODES.DARK : THEME_MODES.LIGHT;
      const currentPref =
        clientSnapshot?.themePreference ?? effectivePreference;
      updateClientTheme(
        currentPref,
        nextSystem,
        currentPref === THEME_MODES.SYSTEM
      );
    };

    const handleStorage = (e) => {
      if (e.key !== THEME_STORAGE_KEY && e.key !== null) return;
      const nextPref = isValidThemePreference(e.newValue)
        ? e.newValue
        : readStoredThemePreference();
      updateClientTheme(nextPref, getSystemResolvedTheme(), true);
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
  }, [initialTheme]);

  const setServerThemeSyncEnabled = useCallback((enabled) => {
    serverSyncEnabledRef.current = Boolean(enabled);
  }, []);

  const syncThemeFromDatabase = useCallback((dbThemePreference) => {
    if (!isValidThemePreference(dbThemePreference)) return;
    saveThemePreference(dbThemePreference);
    updateClientTheme(dbThemePreference, getSystemResolvedTheme(), false);
  }, []);

  const setTheme = useCallback((nextPreference) => {
    if (!isValidThemePreference(nextPreference)) return;
    saveThemePreference(nextPreference);
    updateClientTheme(nextPreference, getSystemResolvedTheme(), true);

    if (typeof window !== "undefined" && serverSyncEnabledRef.current) {
      fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: nextPreference }),
      }).catch(() => {
        // localStorage retains cache if network request fails
      });
    }
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      isDark: state.resolvedTheme === THEME_MODES.DARK,
      setTheme,
      syncThemeFromDatabase,
      setServerThemeSyncEnabled,
    }),
    [state, setTheme, syncThemeFromDatabase, setServerThemeSyncEnabled]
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
