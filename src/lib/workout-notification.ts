// The workout as a notification: the nearest a web app gets to a widget
// (DESIGN.md §18). A page says what to show, the service worker (src/app/sw.ts)
// shows it and counts a rest down, because it keeps running for longer than a
// page in the background. Android only; iPhones can't show one quietly.
import { formatMinutes } from "./calendar";
import type { PageMessage } from "./push-message";
import type { RestState } from "./rest-timer";
import { SPLIT_LABEL } from "./training";
import { formatElapsed, type ActiveSessionSummary } from "./workout";

export type Workout = {
  name: string;
  startedAt: number;
  /** When the running rest ends; null between rests. */
  restEndsAt: number | null;
};

/**
 * What the notification should show, null for nothing. A rest shows from the
 * moment it starts; the rest of the session only while the app is away.
 */
export function workoutToShow(
  session: ActiveSessionSummary | null,
  rest: RestState | null,
  now: number,
  hidden: boolean,
): Workout | null {
  if (!session) return null;
  const restEndsAt = rest && rest.sessionId === session.id && rest.endsAt > now ? rest.endsAt : null;
  if (restEndsAt === null && !hidden) return null;
  return { name: SPLIT_LABEL[session.split], startedAt: new Date(session.startedAt).getTime(), restEndsAt };
}

/** 15:42, in the phone's own timezone. */
function clock(at: number): string {
  const d = new Date(at);
  return formatMinutes(d.getHours() * 60 + d.getMinutes());
}

/**
 * The time the rest ends is there as well as the countdown: if the phone pauses
 * the app, the count stops but the time stays right. Android keeps the small
 * time in the header up to date from `timestamp`.
 */
export function workoutText({ name, startedAt, restEndsAt }: Workout, now: number) {
  return restEndsAt === null
    ? { title: `${name} session`, body: `Started ${clock(startedAt)}`, timestamp: startedAt }
    : {
        // Rounded up, like the rest bar.
        title: `Rest ${formatElapsed(Math.ceil((restEndsAt - now) / 1000) * 1000)}`,
        body: `${name} · next set at ${clock(restEndsAt)}`,
        timestamp: restEndsAt,
      };
}

/** Milliseconds until the countdown shows another second. */
export function untilNextSecond(restEndsAt: number, now: number): number {
  return Math.max(0, restEndsAt - now) % 1000 || 1000;
}

/**
 * Null takes it down, and a pushed "Rest done" with it. `keep` only lets a
 * running countdown go on, so one that was swiped away stays away.
 */
export async function sendWorkout(workout: Workout | null, keep = false): Promise<void> {
  if (workout && !/Android/i.test(navigator.userAgent)) return;
  const registration = await navigator.serviceWorker?.getRegistration();
  registration?.active?.postMessage({ type: "op-workout", workout, keep } satisfies PageMessage);
}
