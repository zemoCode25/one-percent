// Reads for the Today screen. Server-only (uses the database client).
import "server-only";
import { asc, gte, isNull, or } from "drizzle-orm";
import { getDb } from "@/db";
import { todos } from "@/db/schema";
import { appTimeZone, localDate, startOfLocalDay } from "./day";
import { toHM } from "./calendar";
import type { Priority } from "./todo-input";

export type TodayTodo = {
  id: number;
  title: string;
  category: string | null;
  priority: Priority;
  dueDate: string | null;
  /** "HH:MM"; null = any time that day. */
  dueTime: string | null;
  notes: string | null;
  done: boolean;
  /** Local day it was completed, if done. */
  doneDate: string | null;
  /** Local day the task was added (YYYY-MM-DD), for "Added yesterday". */
  createdDate: string;
};

/** The columns a TodayTodo is built from. */
export const todoColumns = {
  id: todos.id,
  title: todos.title,
  category: todos.category,
  priority: todos.priority,
  dueDate: todos.dueDate,
  dueTime: todos.dueTime,
  notes: todos.notes,
  createdAt: todos.createdAt,
  completedAt: todos.completedAt,
};

type TodoRow = Omit<TodayTodo, "done" | "doneDate" | "createdDate"> & { createdAt: Date; completedAt: Date | null };

export function toTodayTodo({ completedAt, createdAt, dueTime, ...t }: TodoRow, timeZone: string): TodayTodo {
  return {
    ...t,
    dueTime: dueTime && toHM(dueTime),
    done: completedAt !== null,
    doneDate: completedAt && localDate(timeZone, completedAt),
    createdDate: localDate(timeZone, createdAt),
  };
}

/**
 * Today's list: every open todo, plus the ones completed since local
 * midnight (they stay in place, struck through, until the day ends).
 * Oldest first so rows don't jump around when one is checked.
 */
export async function getTodayTodos(now: Date = new Date()): Promise<TodayTodo[]> {
  const tz = appTimeZone();
  const dayStart = startOfLocalDay(localDate(tz, now), tz);
  const rows = await getDb()
    .select(todoColumns)
    .from(todos)
    .where(or(isNull(todos.completedAt), gte(todos.completedAt, dayStart)))
    .orderBy(asc(todos.createdAt), asc(todos.id));

  return rows.map((row) => toTodayTodo(row, tz));
}
