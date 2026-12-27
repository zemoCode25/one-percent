// Queues the reminders of the next two days: after a save, and once a day for
// everyone (repeating items, and things saved long ago). Server-only.
import "server-only";
import { and, eq, gte, inArray, isNull, lt, lte, ne, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { events, pushSubscriptions, reminderDeliveries, todoSeries, todos, users } from "@/db/schema";
import { BILLS, isBill } from "./bills";
import { toMinutes } from "./calendar";
import { addDays, userTimeZone } from "./day";
import { canQueue, enqueue, type Enqueue } from "./queue";
import { planReminders, planStreakChecks, type Remindable } from "./reminders";

type Times = { startTime: string | null; endTime: string | null };
type Shared = Pick<Remindable, "id" | "title" | "date" | "repeat" | "reminders">;

const minutes = (time: string | null) => (time === null ? null : toMinutes(time));

/** The three tables as one shape. A task counts from its timeframe, else its due time. */
export function eventRemindable(e: Times & Shared): Remindable {
  const { id, title, date, repeat, reminders } = e;
  return {
    kind: "event",
    id,
    title,
    date,
    repeat,
    reminders,
    start: minutes(e.startTime),
    end: minutes(e.endTime),
    due: false,
    bill: false,
    billAlerts: false,
  };
}
export function taskRemindable(
  kind: "task" | "series",
  t: Times & { dueTime: string | null; category: string | null; billAlerts: boolean } & Shared,
): Remindable {
  const { id, title, date, repeat, reminders } = t;
  const bill = isBill(t.category);
  return {
    kind,
    id,
    title,
    date,
    repeat,
    reminders,
    start: minutes(t.startTime ?? t.dueTime),
    end: minutes(t.endTime),
    due: t.startTime === null,
    bill,
    billAlerts: bill && t.billAlerts,
  };
}

/** Has something to send: its own reminders, or it's a bill of someone who wants those. */
const reminds = (table: typeof todos | typeof todoSeries) =>
  or(
    sql`cardinality(${table.reminders}) > 0`,
    and(eq(users.billAlerts, true), eq(sql`lower(trim(${table.category}))`, BILLS.toLowerCase())),
  );

/**
 * Queues what isn't queued yet for one person, or everyone. Safe to run any
 * number of times. If queueing fails the rows go again, so the next run retries.
 */
export async function queueReminders(
  { userId, now = new Date() }: { userId?: string; now?: Date } = {},
  send: Enqueue = enqueue,
): Promise<number> {
  const db = getDb();
  // Wide enough for every timezone; planReminders() does the exact work.
  const day = now.toISOString().slice(0, 10);
  const from = addDays(day, -1);
  const to = addDays(day, 4);
  const [eventRows, todoRows, seriesRows, streakRows] = await db.batch([
    db
      .select({
        userId: events.userId,
        timezone: users.timezone,
        id: events.id,
        title: events.title,
        date: events.date,
        startTime: events.startTime,
        endTime: events.endTime,
        repeat: events.repeat,
        reminders: events.reminders,
      })
      .from(events)
      .innerJoin(users, eq(events.userId, users.id))
      .where(
        and(
          userId === undefined ? undefined : eq(events.userId, userId),
          sql`cardinality(${events.reminders}) > 0`,
          lte(events.date, to),
          or(gte(events.date, from), ne(events.repeat, "none")),
        ),
      ),
    db
      .select({
        userId: todos.userId,
        timezone: users.timezone,
        id: todos.id,
        title: todos.title,
        date: sql<string>`${todos.dueDate}`,
        dueTime: todos.dueTime,
        startTime: todos.startTime,
        endTime: todos.endTime,
        category: todos.category,
        reminders: todos.reminders,
        billAlerts: users.billAlerts,
      })
      .from(todos)
      .innerJoin(users, eq(todos.userId, users.id))
      .where(
        and(
          userId === undefined ? undefined : eq(todos.userId, userId),
          reminds(todos),
          isNull(todos.completedAt),
          gte(todos.dueDate, from),
          lte(todos.dueDate, to),
        ),
      ),
    db
      .select({
        userId: todoSeries.userId,
        timezone: users.timezone,
        id: todoSeries.id,
        title: todoSeries.title,
        date: todoSeries.firstDate,
        dueTime: todoSeries.dueTime,
        startTime: todoSeries.startTime,
        endTime: todoSeries.endTime,
        repeat: todoSeries.repeat,
        category: todoSeries.category,
        reminders: todoSeries.reminders,
        billAlerts: users.billAlerts,
      })
      .from(todoSeries)
      .innerJoin(users, eq(todoSeries.userId, users.id))
      .where(
        and(
          userId === undefined ? undefined : eq(todoSeries.userId, userId),
          reminds(todoSeries),
          lte(todoSeries.firstDate, to),
        ),
      ),
    // Everyone with a phone to tell. Whether the streak is at risk is decided at the time.
    db
      .selectDistinct({ userId: users.id, timezone: users.timezone })
      .from(users)
      .innerJoin(pushSubscriptions, eq(pushSubscriptions.userId, users.id))
      .where(and(userId === undefined ? undefined : eq(users.id, userId), eq(users.streakAlerts, true))),
  ]);

  const items = [
    ...eventRows.map((r) => ({ ...r, item: eventRemindable(r) })),
    ...todoRows.map((r) => ({ ...r, item: taskRemindable("task", { ...r, repeat: "none" }) })),
    ...seriesRows.map((r) => ({ ...r, item: taskRemindable("series", r) })),
  ].flatMap(({ userId: owner, timezone, item }) =>
    planReminders(item, userTimeZone(timezone), now).map(({ date, fireAt }) => ({
      userId: owner,
      kind: item.kind,
      itemId: item.id,
      date,
      fireAt,
    })),
  );
  const streaks = streakRows.flatMap(({ userId: owner, timezone }) =>
    planStreakChecks(userTimeZone(timezone), now).map(({ date, fireAt }) => ({
      userId: owner,
      kind: "streak" as const,
      itemId: 0,
      date,
      fireAt,
    })),
  );
  return insertAndQueue([...items, ...streaks], send);
}

/** Adds deliveries and queues the ones that weren't there yet. */
export async function insertAndQueue(
  rows: (typeof reminderDeliveries.$inferInsert)[],
  send: Enqueue,
): Promise<number> {
  if (rows.length === 0) return 0;
  const db = getDb();
  const added = await db
    .insert(reminderDeliveries)
    .values(rows)
    .onConflictDoNothing()
    .returning({ id: reminderDeliveries.id, fireAt: reminderDeliveries.fireAt });
  try {
    await send(added.map(({ id, fireAt }) => ({ job: { type: "reminder", id }, at: fireAt })));
  } catch (error) {
    if (added.length > 0) {
      await db.delete(reminderDeliveries).where(inArray(reminderDeliveries.id, added.map((r) => r.id)));
    }
    throw error;
  }
  return added.length;
}

/** Whether saving it can give something to queue. */
export const mayRemind = (t: { reminders: number[]; category?: string | null }) =>
  t.reminders.length > 0 || isBill(t.category ?? null);

/**
 * After a save. False if the reminders couldn't be queued: the item is saved,
 * and the daily run tries again, which may be too late for one due soon.
 */
export async function queueAfterSave(userId: string): Promise<boolean> {
  // Only production sends (see canQueue).
  if (!canQueue()) return process.env.VERCEL_ENV !== "production";
  try {
    await queueReminders({ userId });
    return true;
  } catch (error) {
    console.error("[reminders] queueing failed", error);
    return false;
  }
}

const KEEP_DAYS = 30;

export async function deleteOldDeliveries(now: Date = new Date()): Promise<void> {
  await getDb().delete(reminderDeliveries).where(lt(reminderDeliveries.fireAt, new Date(now.getTime() - KEEP_DAYS * 86_400_000)));
}
