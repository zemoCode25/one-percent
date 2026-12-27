import { defaultCache } from "@serwist/turbopack/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";
import { WORKOUT_TAG, type PushMessage, type WorkerMessage } from "@/lib/push-message";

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
};

const openPages = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });

self.addEventListener("push", (event) => {
  if (event.data) event.waitUntil(show(event.data.json() as PushMessage));
});

async function show(message: PushMessage) {
  const { title, body, tag, reminder } = message;
  const options: ShownOptions = {
    body,
    tag,
    icon: "/icons/icon-192.png",
    badge: "/icons/badge-96.png",
    data: message,
    renotify: true, // sound again when it replaces one, such as the workout timer
  };
  if (reminder) {
    options.actions = [
      { action: "snooze", title: "Snooze 10 min" },
      reminder.canComplete
        ? { action: "done", title: reminder.bill ? "Mark as paid" : "Mark done" }
        : { action: "open", title: "Open" },
    ];
  }
  if (tag === WORKOUT_TAG) {
    // The app on screen shows and buzzes this itself. A push still has to show
    // something, or the browser takes the permission away, so it goes at once.
    if ((await openPages()).some((page) => page.visibilityState === "visible")) {
      await self.registration.showNotification(title, { body, tag, silent: true });
      for (const shown of await self.registration.getNotifications({ tag })) shown.close();
      return;
    }
    options.vibrate = [200, 100, 200];
  }
  await self.registration.showNotification(title, options);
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
