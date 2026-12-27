// What the server sends and the service worker (src/app/sw.ts) shows.
import type { ReminderKind } from "./reminders";

export type PushMessage = {
  title: string;
  body: string;
  /** A newer notification with the same tag replaces the older one. */
  tag: string;
  /** Where a tap goes. */
  url: string;
  /** Reminders only: what Snooze and Mark done act on. */
  reminder?: { kind: ReminderKind; id: number; date: string; canComplete: boolean };
};

/** The workout timer and "Rest done" share it, so one replaces the other. */
export const WORKOUT_TAG = "workout";
/** Sent to open pages when a notification button changed something. */
export const REFRESH_MESSAGE = "op-refresh";
