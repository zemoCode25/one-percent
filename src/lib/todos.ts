// Reads for the Today screen. Server-only (uses the database client).
import "server-only";
import { asc, gte, isNull, or } from "drizzle-orm";
import { getDb } from "@/db";
import { todos } from "@/db/schema";
import { appTimeZone, localDate, startOfLocalDay } from "./day";
import type { Priority } from "./todo-input";

export type TodayTodo = {
  id: number;
  title: string;
  category: string | null;
  priority: Priority;
  dueDate: string | null;
  notes: string | null;
  done: boolean;
  /** Local day the task was added (YYYY-MM-DD), for "Added yesterday". */
  createdDate: string;
};

/**
 * Today's list: every open todo, plus the ones completed since local
 * midnight (they stay in place, struck through, until the day ends).
 * Oldest first so rows don't jump around when one is checked.
 */
export async function getTodayTodos(now: Date = new Date()): Promise<TodayTodo[]> {
  const tz = appTimeZone();
  const dayStart = startOfLocalDay(localDate(tz, now), tz);
  const rows = await getDb()
    .select({
      id: todos.id,
      title: todos.title,
      category: todos.category,
      priority: todos.priority,
      dueDate: todos.dueDate,
      notes: todos.notes,
      createdAt: todos.createdAt,
      completedAt: todos.completedAt,
    })
    .from(todos)
    .where(or(isNull(todos.completedAt), gte(todos.completedAt, dayStart)))
    .orderBy(asc(todos.createdAt), asc(todos.id));

  return rows.map(({ completedAt, createdAt, ...t }) => ({
    ...t,
    done: completedAt !== null,
    createdDate: localDate(tz, createdAt),
  }));
}
