// What happens when a queued time comes: check it still applies, then send.
// Server-only.
import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { events, reminderDeliveries, restTimers, todoSeries, todos, users, workoutSessions } from "@/db/schema";
import { calendarHref } from "./calendar";
import { localDate, userTimeZone } from "./day";
import { sendPush, type Send } from "./push";
import { WORKOUT_TAG, type PushMessage } from "./push-message";
import { eventRemindable, taskRemindable } from "./reminder-plan";
import { fireTimes, reminderBody, type Remindable, type ReminderKind } from "./reminders";
import { occursOn } from "./repeat";
import { turnKey } from "./series";
import { SPLIT_LABEL } from "./training";
import { isAllowedEmail } from "./user";

/** Still worth showing if the phone was off for a while. */
const REMINDER_TTL = 3600;
const REST_TTL = 60;

/**
 * The event or task as it is now, or null if it's gone, done, or no longer on
 * that day. Always looked up as its owner.
 */
export async function loadRemindable(
  userId: string,
  kind: ReminderKind,
  id: number,
  date: string,
): Promise<Remindable | null> {
  const db = getDb();
  if (kind === "event") {
    const [row] = await db.select().from(events).where(and(eq(events.userId, userId), eq(events.id, id)));
    return row && occursOn(row, date) ? eventRemindable(row) : null;
  }
  if (kind === "task") {
    const [row] = await db
      .select()
      .from(todos)
      .where(and(eq(todos.userId, userId), eq(todos.id, id), eq(todos.dueDate, date), isNull(todos.completedAt)));
    return row ? taskRemindable("task", { ...row, date, repeat: "none" }) : null;
  }
  const [[row], doneTurns] = await db.batch([
    db.select().from(todoSeries).where(and(eq(todoSeries.userId, userId), eq(todoSeries.id, id))),
    db
      .select({ id: todos.id })
      .from(todos)
      .where(and(eq(todos.userId, userId), eq(todos.seriesId, id), eq(todos.dueDate, date))),
  ]);
  if (!row || doneTurns.length > 0) return null;
  const item = taskRemindable("series", { ...row, date: row.firstDate });
  return occursOn(item, date) ? item : null;
}

/** Sends a reminder once. False if there was nothing to send. */
export async function sendReminder(deliveryId: number, send: Send = sendPush, now: Date = new Date()): Promise<boolean> {
  const db = getDb();
  const [row] = await db
    .select({ delivery: reminderDeliveries, timezone: users.timezone, email: users.email })
    .from(reminderDeliveries)
    .innerJoin(users, eq(reminderDeliveries.userId, users.id))
    .where(eq(reminderDeliveries.id, deliveryId));
  if (!row || row.delivery.sentAt || !isAllowedEmail(row.email)) return false;
  const { userId, kind, itemId, date, fireAt, snoozed } = row.delivery;
  const timeZone = userTimeZone(row.timezone);

  const item = await loadRemindable(userId, kind, itemId, date);
  if (!item) return false;
  // Moved, or this reminder was taken off: the new times have their own rows.
  if (!snoozed && !fireTimes(item, date, timeZone).some((t) => t.getTime() === fireAt.getTime())) return false;

  // Claimed before sending, so two calls at once can't both send.
  const mine = eq(reminderDeliveries.id, deliveryId);
  const claimed = await db
    .update(reminderDeliveries)
    .set({ sentAt: now })
    .where(and(mine, isNull(reminderDeliveries.sentAt)))
    .returning({ id: reminderDeliveries.id });
  if (claimed.length === 0) return false;
  try {
    return (await send(userId, reminderMessage(item, date, timeZone, now), { ttlSeconds: REMINDER_TTL })) > 0;
  } catch (error) {
    await db.update(reminderDeliveries).set({ sentAt: null }).where(mine); // the retry may send it
    throw error;
  }
}

function reminderMessage(item: Remindable, date: string, timeZone: string, now: Date): PushMessage {
  const target = item.kind === "event" ? `event=${item.id}` : `task=${encodeURIComponent(item.kind === "task" ? `t${item.id}` : turnKey(item.id, date))}`;
  return {
    title: item.title,
    body: reminderBody(item, date, timeZone, now),
    tag: `${item.kind}:${item.id}:${date}`,
    url: `${calendarHref("day", date)}&${target}`,
    reminder: {
      kind: item.kind,
      id: item.id,
      date,
      // A repeating task's turn can't be ticked before its day.
      canComplete: item.kind === "task" || (item.kind === "series" && date <= localDate(timeZone, now)),
    },
  };
}

/** Longest a call waits for the exact end of a rest. */
const MAX_WAIT_MS = 5_000;

/** "Rest done", if that rest is still the one running. */
export async function sendRestDone(userId: string, endsAt: number, send: Send = sendPush): Promise<boolean> {
  const db = getDb();
  const [timer] = await db
    .select({ endsAt: restTimers.endsAt, subscriptionId: restTimers.subscriptionId, split: workoutSessions.split })
    .from(restTimers)
    .innerJoin(workoutSessions, eq(restTimers.sessionId, workoutSessions.id))
    .where(and(eq(restTimers.userId, userId), eq(workoutSessions.userId, userId), eq(workoutSessions.status, "active")));
  if (!timer || timer.endsAt.getTime() !== endsAt) return false;

  // QStash calls slightly early, so a cold start doesn't make the alert late.
  const wait = Math.min(MAX_WAIT_MS, endsAt - Date.now());
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));

  // Removing it claims it. Skipped or moved while waiting: nothing to remove.
  const claimed = await db
    .delete(restTimers)
    .where(and(eq(restTimers.userId, userId), eq(restTimers.endsAt, timer.endsAt)))
    .returning({ userId: restTimers.userId });
  if (claimed.length === 0) return false;
  const sent = await send(
    userId,
    { title: "Rest done", body: `${SPLIT_LABEL[timer.split]} · time for your next set`, tag: WORKOUT_TAG, url: "/train" },
    { ttlSeconds: REST_TTL, subscriptionId: timer.subscriptionId },
  );
  return sent > 0;
}
