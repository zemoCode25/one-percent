// Notifications on this phone: what it can do, and turning them on and off.
// Client only.
import { useSyncExternalStore } from "react";
import { subscribePush, unsubscribePush } from "@/app/(tabs)/push-actions";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export type PushState =
  | "on"
  | "off"
  /** Refused in the phone's settings, which only the person can undo. */
  | "blocked"
  /** An iPhone in Safari: only the installed app gets notifications. */
  | "install"
  | "unsupported";

let state: PushState | null = null;
let endpoint: string | null = null;
const listeners = new Set<() => void>();

function set(next: PushState, address: string | null = null) {
  endpoint = address;
  if (next === state) return;
  state = next;
  for (const notify of listeners) notify();
}

const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

async function subscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

/** Looks again. Permission can change in the phone's settings at any time. */
export async function readPushState(): Promise<PushState> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    set(isIOS() ? "install" : "unsupported");
  } else if (Notification.permission === "denied") {
    set("blocked");
  } else {
    const current = Notification.permission === "granted" ? await subscription().catch(() => null) : null;
    set(current ? "on" : "off", current?.endpoint);
  }
  return state!;
}

/** Null until it has been read. */
export function usePushState(): PushState | null {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => state,
    () => null,
  );
}

/** This phone's push address while notifications are on. */
export const pushEndpoint = () => endpoint;

// ───────── On and off ─────────

const SAVED = "op_push";
const DAY = 86_400_000;

function save(userId: string, current: PushSubscription) {
  const { endpoint: address, keys } = current.toJSON();
  return subscribePush({ endpoint: address, p256dh: keys?.p256dh, auth: keys?.auth }).then((result) => {
    if (result.ok) store(SAVED, JSON.stringify({ userId, endpoint: address, at: Date.now() }));
    return result;
  });
}

/** Tells the server again if the phone's address changed, and once a day in case it was lost. */
export async function syncPush(userId: string): Promise<void> {
  if ((await readPushState()) !== "on") return;
  const saved = JSON.parse(read(SAVED) ?? "null") as { userId: string; endpoint: string; at: number } | null;
  if (saved && saved.userId === userId && saved.endpoint === endpoint && Date.now() - saved.at < DAY) return;
  const current = await subscription();
  if (current) await save(userId, current);
}

const NOT_READY = "The app is still getting ready. Try again in a moment.";

/** Call from a tap: browsers only show the permission question then. Returns an error to show, or null. */
export async function enablePush(userId: string): Promise<string | null> {
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      await readPushState();
      return permission === "denied" ? null : "Notifications weren't allowed.";
    }
    // `ready` never settles without a service worker, as in development.
    const registration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000)),
    ]);
    if (!registration) return NOT_READY;
    const options = { userVisibleOnly: true, applicationServerKey: KEY };
    let current: PushSubscription;
    try {
      current = await registration.pushManager.subscribe(options);
    } catch (error) {
      // Left over from other keys: start again.
      const old = await registration.pushManager.getSubscription();
      if (!old) throw error;
      await old.unsubscribe();
      current = await registration.pushManager.subscribe(options);
    }
    const result = await save(userId, current);
    if (!result.ok) {
      await current.unsubscribe();
      await readPushState();
      return result.error;
    }
    set("on", current.endpoint);
    return null;
  } catch (error) {
    console.error("[push] turning on failed", error);
    await readPushState();
    return "Couldn't turn them on. Check your connection and try again.";
  }
}

export async function disablePush(): Promise<void> {
  const address = await forgetPush();
  // If this fails, the push service reports the phone as gone on the next send.
  if (address) await unsubscribePush(address).catch(() => {});
}

/** Stops this phone's notifications without telling the server. Returns its old address. */
export async function forgetPush(): Promise<string | null> {
  const current = "serviceWorker" in navigator ? await subscription().catch(() => null) : null;
  await current?.unsubscribe().catch(() => {});
  store(SAVED, null);
  await readPushState();
  return current?.endpoint ?? null;
}

// ───────── Settings kept on this phone ─────────

const TIMER = "op_workout_timer";
const DEFAULT = "op_default_reminder";
const ASKED = "op_push_asked";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked
  }
}
function store(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the setting lasts until the page closes.
  }
}

export const workoutTimerOn = () => read(TIMER) !== "off";
export const setWorkoutTimer = (on: boolean) => store(TIMER, on ? null : "off");

/** Offered in Profile. */
export const DEFAULT_REMINDERS = [null, 5, 10, 30] as const;

/** What a new event starts with. Ten minutes once notifications are allowed. */
export function defaultReminder(): number | null {
  const saved = read(DEFAULT);
  if (saved === null) return "Notification" in window && Notification.permission === "granted" ? 10 : null;
  return DEFAULT_REMINDERS.find((m) => String(m) === saved) ?? null;
}
export const setDefaultReminder = (minutes: number | null) => store(DEFAULT, String(minutes));

/** True once: the first save with a reminder asks, after that Profile has the switch. */
export function shouldAskForPush(): boolean {
  if (read(ASKED)) return false;
  store(ASKED, "1");
  return true;
}
