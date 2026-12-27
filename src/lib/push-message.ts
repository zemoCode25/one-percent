// What the server sends and the service worker (src/app/sw.ts) shows.
import type { ReminderKind } from "./reminders";
import type { Workout } from "./workout-notification";

export type PushMessage = {
  title: string;
  body: string;
  /** A newer notification with the same tag replaces the older one. */
  tag: string;
  /** Where a tap goes. */
  url: string;
  /** Reminders only: what Snooze and Mark done act on. */
  reminder?: { kind: ReminderKind; id: number; date: string; canComplete: boolean; bill: boolean };
};

/** The workout timer and "Rest done" share it, so one replaces the other. */
export const WORKOUT_TAG = "workout";
/** Sent by the server, and by the phone itself while it's still counting. */
export const restDone = (name: string): PushMessage => ({
  title: "Rest done",
  body: `${name} · time for your next set`,
  tag: WORKOUT_TAG,
  url: "/train",
});

/**
 * From the service worker to an open page: go somewhere (it answers on the
 * port that comes with it), or reload the data a button changed.
 */
export type WorkerMessage = { type: "op-open"; url: string } | { type: "op-refresh" };
/** From a page to the service worker: see sendWorkout(). */
export type PageMessage = { type: "op-workout"; workout: Workout | null; keep: boolean };
