"use server";

// Todo writes. Every action checks the session first (src/proxy.ts can't be
// relied on for Server Action POSTs) and validates its input, because a
// Server Action is a public endpoint whatever the UI sends.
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

/** For useActionState: (previous state, form data). */
export async function createTodo(_prev: CreateTodoState, form: FormData): Promise<CreateTodoState> {
  await requireAuth();
  const parsed = parseTodoInput(form);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  await getDb().insert(todos).values(parsed.value);
  revalidatePath("/");
  // `at` changes on every success so the sheet can tell one add from the next.
  return { ok: true, at: Date.now() };
}

export async function completeTodo(id: number): Promise<void> {
  await requireAuth();
  const todoId = parseTodoId(id);
  if (todoId === null) return;
  // Only open todos: completing twice keeps the first completion time.
  await getDb()
    .update(todos)
    .set({ completedAt: new Date() })
    .where(and(eq(todos.id, todoId), isNull(todos.completedAt)));
  revalidatePath("/");
}

export async function uncompleteTodo(id: number): Promise<void> {
  await requireAuth();
  const todoId = parseTodoId(id);
  if (todoId === null) return;
  await getDb()
    .update(todos)
    .set({ completedAt: null })
    .where(and(eq(todos.id, todoId), isNotNull(todos.completedAt)));
  revalidatePath("/");
}

export async function deleteTodo(id: number): Promise<void> {
  await requireAuth();
  const todoId = parseTodoId(id);
  if (todoId === null) return;
  await getDb().delete(todos).where(eq(todos.id, todoId));
  revalidatePath("/");
}
