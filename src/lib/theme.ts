// The app's look: light or dark, in one of four colors (src/app/themes.css).
// Kept on the phone, like the notification settings, so it also works offline
// and on the sign-in page.
export const MODES = ["light", "system", "dark"] as const;
export const COLORS = ["green", "purple", "yellow", "red"] as const;
export type ThemeMode = (typeof MODES)[number];
export type ThemeColor = (typeof COLORS)[number];
export type Theme = { mode: ThemeMode; color: ThemeColor };

export const DEFAULT_THEME: Theme = { mode: "light", color: "green" };

const KEY = "op_theme";

/** `--bg` of each theme, for the phone's status bar. Same as in themes.css (tested). */
export const PAGE_COLOR: Record<ThemeColor, { light: string; dark: string }> = {
  green: { light: "#fafbf5", dark: "#0d100a" },
  purple: { light: "#faf9fe", dark: "#100e14" },
  yellow: { light: "#fcfaf6", dark: "#110f09" },
  red: { light: "#fef9f8", dark: "#140d0d" },
};

/** What was saved, or the default for anything missing or unknown. */
export function parseTheme(saved: string | null): Theme {
  const [mode, color] = (saved ?? "").split(" ");
  return {
    mode: MODES.find((m) => m === mode) ?? DEFAULT_THEME.mode,
    color: COLORS.find((c) => c === color) ?? DEFAULT_THEME.color,
  };
}

declare global {
  interface Window {
    /** Applies a theme ("dark purple") to the page; from THEME_SCRIPT. */
    opTheme?: (theme: string) => void;
  }
}

/**
 * Runs in <head> before the first paint, so a dark theme never flashes white.
 * Also follows the phone when it switches between light and dark, and other
 * windows of the app. It owns the theme-color tag: one from Next's `viewport`
 * would put the default color back.
 */
export const THEME_SCRIPT = `(function(){
var bg=${JSON.stringify(PAGE_COLOR)},root=document.documentElement,dark=matchMedia("(prefers-color-scheme: dark)"),now="",meta;
function apply(theme){
now=theme||"";
var part=now.split(" "),color=bg[part[1]]?part[1]:"${DEFAULT_THEME.color}",mode=part[0]==="dark"||part[0]==="system"&&dark.matches?"dark":"light";
root.dataset.color=color;root.dataset.mode=mode;
if(!meta){meta=document.createElement("meta");meta.name="theme-color";document.head.appendChild(meta)}
meta.content=bg[color][mode];
}
var saved=null;try{saved=localStorage.getItem("${KEY}")}catch(e){}
apply(saved);
window.opTheme=apply;
dark.addEventListener("change",function(){apply(now)});
addEventListener("storage",function(e){if(e.key==="${KEY}")apply(e.newValue)});
})()`;

// ───────── Client only ─────────

const listeners = new Set<() => void>();
// Also kept here, so the choice still shows if the phone won't store it.
let current: string | null | undefined;

export function setTheme({ mode, color }: Theme) {
  current = `${mode} ${color}`;
  try {
    localStorage.setItem(KEY, current);
  } catch {
    // Lasts until the app is closed.
  }
  window.opTheme?.(current);
  for (const notify of listeners) notify();
}

/** The saved theme as text (for `parseTheme`), for useSyncExternalStore. */
export function savedTheme(): string | null {
  if (current === undefined) {
    try {
      current = localStorage.getItem(KEY);
    } catch {
      current = null;
    }
  }
  return current;
}

export function subscribeTheme(notify: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    current = e.newValue;
    notify();
  };
  listeners.add(notify);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}
