// The rest countdown that starts when a set is logged. It lives outside React
// and in localStorage, so it keeps going when the session is minimised, the
// page reloads or the phone drops the app. Client only; nothing is saved to
// the database (the set already stores its rest).
import { useSyncExternalStore } from "react";

export type RestState = { sessionId: number; endsAt: number; totalMs: number };
export type RestView = {
  sessionId: number;
  phase: "running" | "done";
  /** Whole seconds left, 0 once done. */
  left: number;
  /** Share of the rest still to go, 0 to 1. */
  fraction: number;
};

/** How long "Rest done" stays up before it hides itself. */
export const DONE_SHOWN_MS = 60_000;
/** Past this, the phone was asleep or the app closed: too late to buzz. */
const BUZZ_WITHIN_MS = 3_000;
const KEY = "op_rest";

/** What to show at `now`; null when there's no rest or it ended a while ago. */
export function restView(rest: RestState | null, now: number): RestView | null {
  if (!rest || now >= rest.endsAt + DONE_SHOWN_MS) return null;
  const leftMs = Math.max(0, rest.endsAt - now);
  return {
    sessionId: rest.sessionId,
    phase: leftMs > 0 ? "running" : "done",
    left: Math.ceil(leftMs / 1000),
    fraction: Math.min(1, leftMs / rest.totalMs),
  };
}

/** Moves the end by `seconds`, never before `now`. */
export function shiftRest(rest: RestState, seconds: number, now: number): RestState {
  const endsAt = Math.max(now, rest.endsAt + seconds * 1000);
  return { ...rest, endsAt, totalMs: Math.max(rest.totalMs, endsAt - now) };
}

export function parseStoredRest(raw: string | null): RestState | null {
  if (!raw) return null;
  try {
    const { sessionId, endsAt, totalMs } = JSON.parse(raw) as RestState;
    const valid = [sessionId, endsAt, totalMs].every((n) => typeof n === "number" && Number.isFinite(n) && n > 0);
    return valid ? { sessionId, endsAt, totalMs } : null;
  } catch {
    return null;
  }
}

let rest: RestState | null = null;
let view: RestView | null = null;
let loaded = false;
let interval: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();
const changed = new Set<() => void>();

function load() {
  if (loaded) return;
  loaded = true;
  try {
    rest = parseStoredRest(localStorage.getItem(KEY));
  } catch {
    // Storage blocked: the timer still works until the page closes.
  }
}

function save(next: RestState | null) {
  loaded = true;
  rest = next;
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    // Same as above.
  }
  for (const notify of changed) notify();
}

export function currentRest(): RestState | null {
  load();
  return rest;
}

/** Called when a rest starts, moves or goes, not every second. Returns how to stop. */
export function onRestChange(notify: () => void): () => void {
  changed.add(notify);
  return () => void changed.delete(notify);
}

function refresh() {
  const now = Date.now();
  const next = restView(rest, now);
  if (rest && view?.phase === "running" && next?.phase === "done" && now - rest.endsAt < BUZZ_WITHIN_MS) {
    // Android only; iPhones have no vibration for web apps.
    navigator.vibrate?.([200, 100, 200]);
  }
  if (rest && !next) save(null);

  if (next && listeners.size > 0) interval ??= setInterval(refresh, 250);
  else {
    clearInterval(interval);
    interval = undefined;
  }

  if (next?.phase === view?.phase && next?.left === view?.left && next?.sessionId === view?.sessionId) return;
  view = next;
  for (const notify of listeners) notify();
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  load();
  refresh();
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) {
      clearInterval(interval);
      interval = undefined;
    }
  };
}

/** Starts (or restarts) the countdown. No rest, or 0, clears it. */
export function startRest(sessionId: number, seconds: number | null) {
  const totalMs = (seconds ?? 0) * 1000;
  save(totalMs > 0 ? { sessionId, endsAt: Date.now() + totalMs, totalMs } : null);
  refresh();
}

export function adjustRest(seconds: number) {
  if (!rest) return;
  save(shiftRest(rest, seconds, Date.now()));
  refresh();
}

export function clearRest() {
  save(null);
  refresh();
}

/** The running rest of this session, updated every second. */
export function useRest(sessionId: number | undefined): RestView | null {
  const current = useSyncExternalStore(
    subscribe,
    () => view,
    () => null,
  );
  return current && current.sessionId === sessionId ? current : null;
}
