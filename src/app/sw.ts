import { defaultCache } from "@serwist/turbopack/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";
import { restDone, WORKOUT_TAG, type PageMessage, type PushMessage, type WorkerMessage } from "@/lib/push-message";
import { untilNextSecond, workoutText, type Workout } from "@/lib/workout-notification";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    // Filled in at build time with the list of static assets to precache.
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

// Must match the additionalPrecacheEntries URL in src/app/serwist/[path]/route.ts.
const OFFLINE_URL = "/~offline";

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  // defaultCache: static assets cache-first, pages and data network-first,
  // so the app never shows stale todos or a stale streak while online.
  runtimeCaching: defaultCache,
  // A page navigation that fails (no network, nothing cached) gets the
  // precached offline page instead of the browser's error screen.
  fallbacks: {
    entries: [
      {
        url: OFFLINE_URL,
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

serwist.addEventListeners();

// ───────── Notifications (Phase 8B) ─────────

// Buttons and vibration are missing from TypeScript's list; Android has both,
// iPhones ignore them.
type ShownOptions = NotificationOptions & {
  actions?: { action: string; title: string }[];
  vibrate?: number[];
  renotify?: boolean;
  timestamp?: number;
};

const openPages = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });
const onScreen = async () => (await openPages()).some((page) => page.visibilityState === "visible");
const ICON = "/icons/icon-192.png";
const BADGE = "/icons/badge-96.png";

self.addEventListener("push", (event) => {
  if (!event.data) return;
  const message = event.data.json() as PushMessage;
  event.waitUntil(message.tag === WORKOUT_TAG ? showRestDone(message) : show(message));
});

async function show(message: PushMessage, extra?: ShownOptions) {
  const { title, body, tag, reminder } = message;
  const options: ShownOptions = {
    body,
    tag,
    icon: ICON,
    badge: BADGE,
    data: message,
    renotify: true, // sound again when it replaces one, such as the workout timer
    ...extra,
  };
  if (reminder) {
    options.actions = [
      { action: "snooze", title: "Snooze 10 min" },
      reminder.canComplete
        ? { action: "done", title: reminder.bill ? "Mark as paid" : "Mark done" }
        : { action: "open", title: "Open" },
    ];
  }
  await self.registration.showNotification(title, options);
}

// ── The workout, and the rest counting down in it

// What it shows now. The newest message wins: a loop stops when this is no
// longer its own. "done" once the rest is over, null when there's nothing.
let workout: Workout | "done" | null = null;
let doneAt = 0;
/** The server's "Rest done" for a rest this phone already announced. */
const SAME_REST_MS = 30_000;
/** Later than this, the phone had paused the app: too late to buzz. */
const BUZZ_WITHIN_MS = 5_000;
/** How far the phone's clock and the server's may be apart. */
const CLOCK_MS = 10_000;

self.addEventListener("message", (event) => {
  const message = event.data as PageMessage | undefined;
  if (message?.type !== "op-workout") return;
  if (message.keep && (workout === null || workout === "done")) return;
  workout = message.workout;
  // Browsers let one event run for five minutes; a page renews it with `keep`.
  event.waitUntil(workout ? runWorkout(workout) : closeWorkout());
});

self.addEventListener("notificationclose", (event) => {
  // Swiped away: don't bring it back a second later.
  if (event.notification.tag === WORKOUT_TAG) workout = null;
});

async function runWorkout(mine: Workout) {
  // From the precache, so redrawing every second doesn't use the network.
  const [icon, badge] = await Promise.all([stored(ICON), stored(BADGE)]);
  while (workout === mine) {
    const now = Date.now();
    const { restEndsAt } = mine;
    if (restEndsAt !== null && now >= restEndsAt) {
      const message = restDone(mine.name);
      return showRestDone(message, now - restEndsAt > BUZZ_WITHIN_MS);
    }
    const { title, ...text } = workoutText(mine, now);
    const options: ShownOptions = {
      ...text,
      tag: WORKOUT_TAG,
      icon,
      badge,
      silent: true,
      data: { url: "/train", tag: WORKOUT_TAG },
    };
    await self.registration.showNotification(title, options);
    // Taken down while it was being drawn.
    if (workout === null) return closeWorkout();
    if (restEndsAt === null) return;
    await new Promise((resolve) => setTimeout(resolve, untilNextSecond(restEndsAt, Date.now())));
  }
}

/** From the countdown reaching zero or from the server, whichever is first. */
async function showRestDone(message: PushMessage, quiet = false) {
  const counting = workout !== null && workout !== "done" ? workout.restEndsAt : null;
  // A late one for the previous rest. The countdown is showing already.
  if (counting !== null && counting > Date.now() + CLOCK_MS) return;
  const repeated = workout === "done" && Date.now() - doneAt < SAME_REST_MS;
  workout = "done";
  if (!repeated) doneAt = Date.now();
  // The app on screen shows and buzzes this itself. A push still has to show
  // something, or the browser takes the permission away, so it goes at once.
  if (await onScreen()) {
    await show(message, { silent: true, renotify: false });
    return closeWorkout();
  }
  await show(message, quiet || repeated ? { silent: true, renotify: false } : { vibrate: [200, 100, 200] });
}

/** Also clears a "Rest done". */
async function closeWorkout() {
  for (const shown of await self.registration.getNotifications({ tag: WORKOUT_TAG })) shown.close();
}

/** A stored image as a data URL, or its path if it isn't stored. */
async function stored(path: string): Promise<string> {
  const response = await serwist.matchPrecache(path);
  if (!response) return path;
  const bytes = new Uint8Array(await response.arrayBuffer());
  return `data:image/png;base64,${btoa(String.fromCharCode(...bytes))}`;
}

self.addEventListener("notificationclick", (event) => {
  const message = event.notification.data as PushMessage;
  const { action } = event;
  event.notification.close();
  event.waitUntil(action === "snooze" || action === "done" ? act(action, message) : open(message.url));
});

/** Snooze or Mark done, without opening the app unless it fails. */
async function act(action: "snooze" | "done", { reminder, url }: PushMessage) {
  try {
    const response = await fetch("/api/push/action", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, ...reminder }),
    });
    // Signed out, it's sent on to the login page.
    if (!response.ok || response.redirected) throw new Error(`Notification button: ${response.status}`);
    if (action === "done") {
      for (const page of await openPages()) page.postMessage({ type: "op-refresh" } satisfies WorkerMessage);
    }
  } catch {
    await open(url);
  }
}

/** In the app if it's open, so nothing reloads. */
async function open(url: string) {
  const pages = await openPages();
  const page = pages.find((p) => p.visibilityState === "visible") ?? pages[0];
  if (!page) return void (await self.clients.openWindow(url));
  await page.focus();
  const answered = await new Promise<boolean>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => resolve(true);
    page.postMessage({ type: "op-open", url } satisfies WorkerMessage, [port2]);
    setTimeout(() => resolve(false), 1500);
  });
  // The login page, or one that crashed, doesn't answer.
  if (!answered) await page.navigate(url).catch(() => self.clients.openWindow(url));
}
