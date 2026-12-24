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
import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { todos } from "@/db/schema";
import { recountTodosForDay } from "@/lib/activity-writes";
import { appTimeZone, localDate } from "@/lib/day";
import { requireAuth } from "@/lib/session";
import { parseTodoId, parseTodoInput } from "@/lib/todo-input";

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
  const result = await write("create", () => getDb().insert(todos).values(parsed.value));
  // `at` changes on every success so callers can tell one add from the next.
  return result.ok ? { ok: true, at: Date.now() } : result;
}

/**
 * For useActionState in the task sheet: saves title, category, priority, due
 * date and time, and notes. Never touches completed_at, so the streak and grid (and
 * daily_activity) are unaffected by an edit.
 */
export async function updateTodo(_prev: UpdateTodoState, form: FormData): Promise<UpdateTodoState> {
  await requireAuth();
  const todoId = parseTodoId(form.get("id"));
  if (todoId === null) return { ok: false, error: "Unknown task." };
  const parsed = parseTodoInput(form);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  let found = true;
  const result = await write("update", async () => {
    const rows = await getDb()
      .update(todos)
      .set(parsed.value)
      .where(eq(todos.id, todoId))
      .returning({ id: todos.id });
    found = rows.length > 0;
  });
  if (result.ok && !found) return { ok: false, error: "This task no longer exists." };
  return result.ok ? { ok: true, at: Date.now() } : result;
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

/** The local day a todo was completed on, or null if it's open or missing. */
async function completedDay(todoId: number, timeZone: string): Promise<string | null> {
  const [row] = await getDb()
    .select({ completedAt: todos.completedAt })
    .from(todos)
    .where(eq(todos.id, todoId));
  return row?.completedAt ? localDate(timeZone, row.completedAt) : null;
}
