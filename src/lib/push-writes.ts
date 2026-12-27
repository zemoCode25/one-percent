// Writes behind the notification settings, buttons and rest alerts. The
// callers check who is signed in; everything here filters by that user.
// Server-only.
import "server-only";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { pushSubscriptions, restTimers, workoutSessions } from "@/db/schema";
import { isRealDate } from "./day";
import { canQueue, enqueue, type Enqueue } from "./queue";
import { insertAndQueue } from "./reminder-plan";
import { loadRemindable } from "./reminder-send";
import { SNOOZE_MINUTES, type ReminderKind } from "./reminders";
import type { AppUser } from "./user";

// The server posts to this address, so only real push services are accepted.
const PUSH_HOSTS = ["googleapis.com", "push.apple.com", "push.services.mozilla.com", "notify.windows.com"];

export type SubscriptionInput = { endpoint: string; p256dh: string; auth: string };

export function parseSubscription(input: unknown): SubscriptionInput | null {
  const { endpoint, p256dh, auth } = (input ?? {}) as Record<string, unknown>;
  if (![endpoint, p256dh, auth].every((v) => typeof v === "string" && v !== "" && v.length <= 2000)) return null;
  try {
    const url = new URL(endpoint as string);
    if (url.protocol !== "https:" || url.port !== "") return null;
    if (!PUSH_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`))) return null;
  } catch {
    return null;
  }
  return { endpoint, p256dh, auth } as SubscriptionInput;
}

/** A device belongs to whoever turned notifications on last. */
export async function saveSubscription(user: AppUser, { endpoint, p256dh, auth }: SubscriptionInput): Promise<void> {
  await getDb()
    .insert(pushSubscriptions)
    .values({ userId: user.id, endpoint, p256dh, auth })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { userId: user.id, p256dh, auth } });
}

export async function removeSubscription(user: AppUser, endpoint: string): Promise<void> {
  await getDb()
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, user.id), eq(pushSubscriptions.endpoint, endpoint)));
}

const KINDS: readonly ReminderKind[] = ["event", "task", "series"];
export type ReminderTarget = { kind: ReminderKind; id: number; date: string };

export function parseTarget(input: unknown): ReminderTarget | null {
  const { kind, id, date } = (input ?? {}) as Record<string, unknown>;
  if (!KINDS.includes(kind as ReminderKind) || !Number.isSafeInteger(id) || (id as number) <= 0) return null;
  if (typeof date !== "string" || !isRealDate(date)) return null;
  return { kind: kind as ReminderKind, id: id as number, date };
}

/** Reminds again in 10 minutes. False if it's gone or already done. */
export async function snoozeReminder(user: AppUser, target: ReminderTarget, send: Enqueue = enqueue): Promise<boolean> {
  const { kind, id, date } = target;
  if (!(await loadRemindable(user.id, kind, id, date))) return false;
  const fireAt = new Date(Date.now() + SNOOZE_MINUTES * 60_000);
  await insertAndQueue([{ userId: user.id, kind, itemId: id, date, fireAt, snoozed: true }], send);
  return true;
}

/** Longer than any rest that can be typed (SET_LIMITS.restSeconds). */
const MAX_REST_MS = 3_700_000;
/** Called this much early, to be ready when the rest ends. */
const EARLY_MS = 1_500;

/**
 * Remembers when this device's rest ends, or forgets it (`endsAt` null). An
 * earlier alert still in the queue finds its time gone and sends nothing.
 */
export async function setRestAlert(
  user: AppUser,
  input: { endpoint: unknown; sessionId: unknown; endsAt: unknown },
  send: Enqueue | null = canQueue() ? enqueue : null,
): Promise<boolean> {
  const db = getDb();
  const { endpoint, sessionId, endsAt } = input;
  if (endsAt === null) {
    await db.delete(restTimers).where(eq(restTimers.userId, user.id));
    return true;
  }
  const left = Number.isSafeInteger(endsAt) ? (endsAt as number) - Date.now() : 0;
  if (typeof endpoint !== "string" || !Number.isSafeInteger(sessionId) || left <= 0 || left > MAX_REST_MS) return false;
  const [[device], [session]] = await db.batch([
    db
      .select({ id: pushSubscriptions.id })
      .from(pushSubscriptions)
      .where(and(eq(pushSubscriptions.userId, user.id), eq(pushSubscriptions.endpoint, endpoint))),
    db
      .select({ id: workoutSessions.id })
      .from(workoutSessions)
      .where(
        and(
          eq(workoutSessions.userId, user.id),
          eq(workoutSessions.id, sessionId as number),
          eq(workoutSessions.status, "active"),
        ),
      ),
  ]);
  if (!device || !session) return false;
  const timer = { sessionId: session.id, subscriptionId: device.id, endsAt: new Date(endsAt as number) };
  await db
    .insert(restTimers)
    .values({ userId: user.id, ...timer })
    .onConflictDoUpdate({ target: restTimers.userId, set: timer });
  await send?.([{ job: { type: "rest", userId: user.id, endsAt: endsAt as number }, at: new Date((endsAt as number) - EARLY_MS) }]);
  return true;
}
