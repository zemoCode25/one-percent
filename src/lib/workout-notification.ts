// The workout as a notification while the app is in the background: the nearest
// a web app gets to a widget (DESIGN.md §18). Android only; iPhones can't show
// one quietly. No seconds in it: Android pauses web apps in the background, so
// the text can't count. The small time in its header does, kept by Android from
// `timestamp`.
import { formatMinutes } from "./calendar";
import { WORKOUT_TAG } from "./push-message";
import type { RestState } from "./rest-timer";
import { SPLIT_LABEL } from "./training";
import type { ActiveSessionSummary } from "./workout";

/** 15:42, in the phone's own timezone. */
function clock(at: number): string {
  const d = new Date(at);
  return formatMinutes(d.getHours() * 60 + d.getMinutes());
}

export function workoutText(session: ActiveSessionSummary, rest: RestState | null, now: number) {
  const name = SPLIT_LABEL[session.split];
  const startedAt = new Date(session.startedAt).getTime();
  return rest && rest.sessionId === session.id && rest.endsAt > now
    ? { title: `Rest ends ${clock(rest.endsAt)}`, body: `${name} · started ${clock(startedAt)}`, timestamp: rest.endsAt }
    : { title: `${name} session`, body: `Started ${clock(startedAt)}`, timestamp: startedAt };
}

export async function showWorkout(session: ActiveSessionSummary, rest: RestState | null): Promise<void> {
  if (!/Android/i.test(navigator.userAgent)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const { title, ...text } = workoutText(session, rest, Date.now());
  // `timestamp` is missing from TypeScript's list; Chrome on Android has it.
  const options: NotificationOptions & { timestamp: number } = {
    ...text,
    tag: WORKOUT_TAG,
    icon: "/icons/icon-192.png",
    badge: "/icons/badge-96.png",
    silent: true,
    data: { url: "/train", tag: WORKOUT_TAG },
  };
  await registration?.showNotification(title, options);
  // Opened again while it was being shown.
  if (document.visibilityState === "visible") await hideWorkout();
}

/** Also clears a "Rest done" that was pushed. */
export async function hideWorkout(): Promise<void> {
  const registration = await navigator.serviceWorker?.getRegistration();
  const shown = (await registration?.getNotifications({ tag: WORKOUT_TAG })) ?? [];
  for (const notification of shown) notification.close();
}
