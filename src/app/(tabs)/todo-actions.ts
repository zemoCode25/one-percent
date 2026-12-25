"use server";

// Todo writes. Every action checks the session first (src/proxy.ts can't be
// relied on for Server Action POSTs) and validates its input, because a
// Server Action is a public endpoint whatever the UI sends.
//
// Database failures (a gym with no signal, a Neon cold start that times out)
// come back as a result, not a thrown error: a throw from a form action or a
// transition reaches the error boundary and replaces the whole screen.
//
// Completing, uncompleting or deleting a completed todo also recounts that
// day's daily_activity row in the same db.batch (one transaction), so the
// streak and grid never read a stale rollup (CLAUDE.md).
//
// A repeating task is one todo_series row. Ticking a turn inserts a completed
// todo for that day and undoing deletes it, with the same recount.
import { and, eq, gte, isNotNull, isNull, max, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { todoSeries, todos } from "@/db/schema";
import { recountTodosForDay } from "@/lib/activity-writes";
import { isBill } from "@/lib/bills";
import { appTimeZone, isRealDate, localDate, startOfLocalDay } from "@/lib/day";
import { occursOn, type Repeat } from "@/lib/repeat";
import { requireAuth } from "@/lib/session";
import { parseTodoId, parseTodoInput, type TodoInput } from "@/lib/todo-input";

export type CreateTodoState = { ok: true; at: number } | { ok: false; error: string } | undefined;
export type UpdateTodoState = CreateTodoState;
export type TodoResult = { ok: true } | { ok: false; error: string };

const SAVE_FAILED = "Couldn't save. Check your connection and try again.";

/** Runs a write; logs and converts a database error into a failed result. */
async function write(label: string, run: () => Promise<unknown>): Promise<TodoResult> {
  try {
    await run();
  } catch (error) {
    console.error(`[todos] ${label} failed`, error);
    return { ok: false, error: SAVE_FAILED };
  }
  revalidatePath("/");
  revalidatePath("/calendar");
  revalidatePath("/tasks/progress");
  return { ok: true };
}

/** For useActionState: (previous state, form data). */
export async function createTodo(_prev: CreateTodoState, form: FormData): Promise<CreateTodoState> {
  await requireAuth();
  const parsed = parseTodoInput(form);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const { repeat, ...values } = parsed.value;
  const series = seriesValues(values, repeat);
  const result = await write("create", () =>
    series ? getDb().insert(todoSeries).values(series) : getDb().insert(todos).values(values),
  );
  // `at` changes on every success so callers can tell one add from the next.
  return result.ok ? { ok: true, at: Date.now() } : result;
}

type TodoValues = Omit<TodoInput, "repeat">;

/** The todo_series row for a task that repeats, or null for one that doesn't. */
function seriesValues({ dueDate, ...values }: TodoValues, repeat: Repeat) {
  return repeat === "none" || dueDate === null ? null : { ...values, firstDate: dueDate, repeat };
}

/**
 * For useActionState in the task sheet. Saves a one-off task (`id`) or a
 * repeating one (`seriesId`), and turns one into the other when the repeat
 * changes. Never touches completed_at, so the streak and grid (and
 * daily_activity) are unaffected by an edit.
 */
export async function updateTodo(_prev: UpdateTodoState, form: FormData): Promise<UpdateTodoState> {
  await requireAuth();
  const seriesId = parseTodoId(form.get("seriesId"));
  const todoId = parseTodoId(form.get("id"));
  if (seriesId === null && todoId === null) return { ok: false, error: "Unknown task." };
  const parsed = parseTodoInput(form);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const { repeat, ...values } = parsed.value;
  let found = true;
  const result = await write("update", async () => {
    found =
      seriesId !== null
        ? await saveSeries(seriesId, String(form.get("turnDate") ?? ""), values, repeat)
        : await saveTodo(todoId!, values, repeat);
  });
  if (result.ok && !found) return { ok: false, error: "This task no longer exists." };
  return result.ok ? { ok: true, at: Date.now() } : result;
}

/** False if the task is gone. */
async function saveTodo(todoId: number, values: TodoValues, repeat: Repeat): Promise<boolean> {
  const db = getDb();
  const series = seriesValues(values, repeat);
  const thisTodo = eq(todos.id, todoId);
  if (!series) {
    const rows = await db.update(todos).set(values).where(thisTodo).returning({ id: todos.id });
    return rows.length > 0;
  }
  // It repeats from now on: an open task becomes the series, a done one its first turn.
  const [row] = await db
    .select({ completedAt: todos.completedAt, createdAt: todos.createdAt })
    .from(todos)
    .where(thisTodo);
  if (!row) return false;
  const newest = db.select({ id: max(todoSeries.id) }).from(todoSeries);
  await db.batch([
    db.insert(todoSeries).values({ ...series, createdAt: row.createdAt }),
    row.completedAt === null
      ? db.delete(todos).where(thisTodo)
      : db.update(todos).set({ ...values, seriesId: sql`(${newest})` }).where(thisTodo),
  ]);
  return true;
}

/**
 * Edits apply to the turns not done yet, and to the one the sheet was opened
 * on. What was paid for a bill never changes. False if the task is gone.
 */
async function saveSeries(
  seriesId: number,
  turnDate: string,
  values: TodoValues,
  repeat: Repeat,
): Promise<boolean> {
  const db = getDb();
  const [old] = await db.select().from(todoSeries).where(eq(todoSeries.id, seriesId));
  if (!old) return false;
  const { title, category, priority, notes, dueTime, startTime, endTime } = values;
  const details = { title, category, priority, notes, dueTime, startTime, endTime };
  const turn = (date: string) => and(eq(todos.seriesId, seriesId), eq(todos.dueDate, date));

  const series = seriesValues(values, repeat);
  if (series) {
    const save = db.update(todoSeries).set(series).where(eq(todoSeries.id, seriesId));
    await (isRealDate(turnDate) ? db.batch([save, db.update(todos).set(details).where(turn(turnDate))]) : save);
    return true;
  }
  // It stops repeating: one task is left, unless that turn is already done.
  // Finished turns stay as ordinary completed todos (the key is set null).
  const [done] = values.dueDate
    ? await db.select({ id: todos.id }).from(todos).where(turn(values.dueDate))
    : [];
  await db.batch([
    done
      ? db.update(todos).set(details).where(eq(todos.id, done.id))
      : db.insert(todos).values({ ...values, createdAt: old.createdAt }),
    db.delete(todoSeries).where(eq(todoSeries.id, seriesId)),
  ]);
  return true;
}

export async function completeTodo(id: number): Promise<TodoResult> {
  await requireAuth();
  const todoId = parseTodoId(id);
  if (todoId === null) return { ok: false, error: "Unknown task." };
  const tz = appTimeZone();
  const now = new Date();
  return write("complete", () =>
    getDb().batch([
      // Only open todos: completing twice keeps the first completion time.
      getDb()
        .update(todos)
        .set({ completedAt: now })
        .where(and(eq(todos.id, todoId), isNull(todos.completedAt))),
      recountTodosForDay(localDate(tz, now), tz),
    ]),
  );
}

export async function uncompleteTodo(id: number): Promise<TodoResult> {
  await requireAuth();
  const todoId = parseTodoId(id);
  if (todoId === null) return { ok: false, error: "Unknown task." };
  const tz = appTimeZone();
  return write("uncomplete", async () => {
    const day = await completedDay(todoId, tz);
    if (day === null) return; // already open (or gone): nothing to change
    await getDb().batch([
      getDb()
        .update(todos)
        .set({ completedAt: null })
        .where(and(eq(todos.id, todoId), isNotNull(todos.completedAt))),
      recountTodosForDay(day, tz),
    ]);
  });
}

export async function deleteTodo(id: number): Promise<TodoResult> {
  await requireAuth();
  const todoId = parseTodoId(id);
  if (todoId === null) return { ok: false, error: "Unknown task." };
  const tz = appTimeZone();
  return write("delete", async () => {
    const day = await completedDay(todoId, tz);
    const remove = getDb().delete(todos).where(eq(todos.id, todoId));
    // Deleting a completed todo takes it out of that day's count too.
    await (day === null ? remove : getDb().batch([remove, recountTodosForDay(day, tz)]));
  });
}

/** Ticks or unticks one turn of a repeating task, by the day it's for. */
export async function setTurnDone(seriesId: number, date: string, done: boolean): Promise<TodoResult> {
  await requireAuth();
  const id = parseTodoId(seriesId);
  if (id === null || typeof date !== "string" || !isRealDate(date)) return { ok: false, error: "Unknown task." };
  const tz = appTimeZone();
  const now = new Date();
  const today = localDate(tz, now);
  const turn = and(eq(todos.seriesId, id), eq(todos.dueDate, date));
  let error: string | null = null;

  const result = await write(done ? "complete turn" : "uncomplete turn", async () => {
    const db = getDb();
    if (!done) {
      const [row] = await db.select({ completedAt: todos.completedAt }).from(todos).where(turn);
      if (!row?.completedAt) return; // already open: nothing to change
      await db.batch([db.delete(todos).where(turn), recountTodosForDay(localDate(tz, row.completedAt), tz)]);
      return;
    }
    const [series] = await db.select().from(todoSeries).where(eq(todoSeries.id, id));
    if (!series) error = "This task no longer exists.";
    else if (!occursOn({ date: series.firstDate, repeat: series.repeat }, date)) error = "It isn't due that day any more.";
    else if (date > today && !isBill(series.category)) error = "It isn't due yet.";
    if (error) return;
    const { title, category, priority, amount, notes, dueTime, startTime, endTime, createdAt } = series;
    const details = { title, category, priority, amount, notes, dueTime, startTime, endTime, createdAt };
    await db.batch([
      // Ticking twice keeps the first completion time.
      db
        .insert(todos)
        .values({ ...details, seriesId: id, dueDate: date, completedAt: now })
        .onConflictDoNothing({ target: [todos.seriesId, todos.dueDate] }),
      recountTodosForDay(today, tz),
    ]);
  });
  return error ? { ok: false, error } : result;
}

/** Deletes a repeating task and what was done of it today. Turns done on earlier days stay. */
export async function deleteSeries(seriesId: number): Promise<TodoResult> {
  await requireAuth();
  const id = parseTodoId(seriesId);
  if (id === null) return { ok: false, error: "Unknown task." };
  const tz = appTimeZone();
  const today = localDate(tz, new Date());
  return write("delete series", () =>
    getDb().batch([
      getDb()
        .delete(todos)
        .where(and(eq(todos.seriesId, id), gte(todos.completedAt, startOfLocalDay(today, tz)))),
      getDb().delete(todoSeries).where(eq(todoSeries.id, id)),
      recountTodosForDay(today, tz),
    ]),
  );
}

/** The local day a todo was completed on, or null if it's open or missing. */
async function completedDay(todoId: number, timeZone: string): Promise<string | null> {
  const [row] = await getDb()
    .select({ completedAt: todos.completedAt })
    .from(todos)
    .where(eq(todos.id, todoId));
  return row?.completedAt ? localDate(timeZone, row.completedAt) : null;
}
