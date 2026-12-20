"use server";

// Todo writes. Every action checks the session first (src/proxy.ts can't be
// relied on for Server Action POSTs) and validates its input, because a
// Server Action is a public endpoint whatever the UI sends.
//
// Database failures (a gym with no signal, a Neon cold start that times out)
// come back as a result, not a thrown error: a throw from a form action or a
// transition reaches the error boundary and replaces the whole screen.
//
// Phase 4 extends completeTodo / uncompleteTodo to update daily_activity in
// the same db.batch (CLAUDE.md: never recompute the streak on load).
import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { todos } from "@/db/schema";
import { requireAuth } from "@/lib/session";
import { parseTodoId, parseTodoInput } from "@/lib/todo-input";

export type CreateTodoState = { ok: true; at: number } | { ok: false; error: string } | undefined;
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

export async function completeTodo(id: number): Promise<TodoResult> {
  await requireAuth();
  const todoId = parseTodoId(id);
  if (todoId === null) return { ok: false, error: "Unknown task." };
  // Only open todos: completing twice keeps the first completion time.
  return write("complete", () =>
    getDb()
      .update(todos)
      .set({ completedAt: new Date() })
      .where(and(eq(todos.id, todoId), isNull(todos.completedAt))),
  );
}

export async function uncompleteTodo(id: number): Promise<TodoResult> {
  await requireAuth();
  const todoId = parseTodoId(id);
  if (todoId === null) return { ok: false, error: "Unknown task." };
  return write("uncomplete", () =>
    getDb()
      .update(todos)
      .set({ completedAt: null })
      .where(and(eq(todos.id, todoId), isNotNull(todos.completedAt))),
  );
}

export async function deleteTodo(id: number): Promise<TodoResult> {
  await requireAuth();
  const todoId = parseTodoId(id);
  if (todoId === null) return { ok: false, error: "Unknown task." };
  return write("delete", () => getDb().delete(todos).where(eq(todos.id, todoId)));
}
