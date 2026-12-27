"use server";

// Calendar event writes. Same rules as todo-actions.ts: check the session,
// validate everything, and return database failures as results. Events never
// touch daily_activity; they don't count toward the streak or goals.
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { events } from "@/db/schema";
import { parseEventInput } from "@/lib/event-input";
import { mayRemind, queueAfterSave } from "@/lib/reminder-plan";
import { requireAuth } from "@/lib/session";
import { parseTodoId as parseId } from "@/lib/todo-input";

/** `remindersFailed`: saved, but its reminders may not arrive. */
export type EventResult = { ok: true; remindersFailed?: boolean } | { ok: false; error: string };

const SAVE_FAILED = "Couldn't save. Check your connection and try again.";
const GONE = "This event no longer exists.";

/** Runs a write that returns the rows it touched. */
async function write(label: string, run: () => Promise<{ id: number }[]>): Promise<EventResult> {
  let rows: { id: number }[];
  try {
    rows = await run();
  } catch (error) {
    console.error(`[events] ${label} failed`, error);
    return { ok: false, error: SAVE_FAILED };
  }
  revalidatePath("/calendar");
  revalidatePath("/"); // Up next
  return rows.length > 0 ? { ok: true } : { ok: false, error: GONE };
}

export async function createEvent(form: FormData): Promise<EventResult> {
  const user = await requireAuth();
  const parsed = parseEventInput(form);
  if (!parsed.ok) return parsed;
  const result = await write("create", () =>
    getDb().insert(events).values({ ...parsed.value, userId: user.id }).returning({ id: events.id }),
  );
  return result.ok ? { ok: true, remindersFailed: mayRemind(parsed.value) && !(await queueAfterSave(user.id)) } : result;
}

/** Changes every occurrence of a repeating event. */
export async function updateEvent(form: FormData): Promise<EventResult> {
  const user = await requireAuth();
  const id = parseId(form.get("id"));
  if (id === null) return { ok: false, error: GONE };
  const parsed = parseEventInput(form);
  if (!parsed.ok) return parsed;
  const result = await write("update", () =>
    getDb().update(events).set(parsed.value).where(and(eq(events.userId, user.id), eq(events.id, id))).returning({ id: events.id }),
  );
  return result.ok ? { ok: true, remindersFailed: mayRemind(parsed.value) && !(await queueAfterSave(user.id)) } : result;
}

/** Removes every occurrence. Deleting one that's already gone succeeds. */
export async function deleteEvent(eventId: number): Promise<EventResult> {
  const user = await requireAuth();
  const id = parseId(eventId);
  if (id === null) return { ok: false, error: GONE };
  const result = await write("delete", () =>
    getDb().delete(events).where(and(eq(events.userId, user.id), eq(events.id, id))).returning({ id: events.id }),
  );
  return !result.ok && result.error === GONE ? { ok: true } : result;
}
