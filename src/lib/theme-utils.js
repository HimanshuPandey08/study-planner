export const THEME_STORAGE_KEY = "study-planner-theme";

export const THEME_MODES = {
  LIGHT: "LIGHT",
  DARK: "DARK",
  SYSTEM: "SYSTEM",
};

export const VALID_THEME_PREFERENCES = [
  THEME_MODES.LIGHT,
  THEME_MODES.DARK,
  THEME_MODES.SYSTEM,
];

export function isValidThemePreference(value) {
  return VALID_THEME_PREFERENCES.includes(value);
}

export function getSystemResolvedTheme() {
  if (typeof window === "undefined" || !window.matchMedia) {
    return THEME_MODES.LIGHT;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? THEME_MODES.DARK
    : THEME_MODES.LIGHT;
}

export function readStoredThemePreference() {
  if (typeof window === "undefined") {
    return THEME_MODES.SYSTEM;
  }
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidThemePreference(raw)) {
      return raw;
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return THEME_MODES.SYSTEM;
}

export function saveThemePreference(preference) {
  if (typeof window === "undefined" || !isValidThemePreference(preference)) {
    return;
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function resolveTheme(preference, systemTheme) {
  if (preference === THEME_MODES.DARK) return THEME_MODES.DARK;
  if (preference === THEME_MODES.LIGHT) return THEME_MODES.LIGHT;
  return systemTheme === THEME_MODES.DARK
    ? THEME_MODES.DARK
    : THEME_MODES.LIGHT;
}

let transitionTimerId = null;

export function applyThemeToDocument(
  resolvedTheme,
  preference,
  { animate = false } = {}
) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const isDark = resolvedTheme === THEME_MODES.DARK;

  if (animate) {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!prefersReducedMotion) {
      root.classList.add("theme-transition");
      if (transitionTimerId) {
        window.clearTimeout(transitionTimerId);
      }
      transitionTimerId = window.setTimeout(() => {
        root.classList.remove("theme-transition");
        transitionTimerId = null;
      }, 360);
    }
  }

  root.classList.toggle("dark", isDark);
  root.style.colorScheme = isDark ? "dark" : "light";
  root.dataset.theme = isDark ? "dark" : "light";
  root.dataset.themePreference = preference;
}

/**
 * Blocking inline initialization script executed in <head> before first paint
 * so saved or OS-preferred Dark Mode applies immediately with zero flash.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}";var s=window.localStorage.getItem(k);var p=(s==="LIGHT"||s==="DARK"||s==="SYSTEM")?s:"SYSTEM";var d=p==="DARK"||(p==="SYSTEM"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";r.dataset.theme=d?"dark":"light";r.dataset.themePreference=p;}catch(e){}})();`;
