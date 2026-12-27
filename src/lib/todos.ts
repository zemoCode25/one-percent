// Reads for the task lists. Server-only (uses the database client).
import "server-only";
import { and, asc, eq, getTableColumns, gte, isNull, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { todoSeries, todos } from "@/db/schema";
import { BILLS } from "./bills";
import { toHM } from "./calendar";
import { addDays, localDate, startOfLocalDay } from "./day";
import type { Repeat } from "./repeat";
import { isFixed, openTurnsForToday, seriesInfo, turnKey, type DoneTurn, type SeriesInfo, type TodoSeries } from "./series";
import type { TaskTimes } from "./task-time";
import type { Priority } from "./todo-input";
import type { AppUser } from "./user";

export type TodayTodo = TaskTimes & {
  /** Identifies the row in lists; a repeating task's turn keeps its key when ticked. */
  key: string;
  /** The todos row; null for a turn that isn't done yet. */
  id: number | null;
  /** The repeating task this is a turn of. */
  series: SeriesInfo | null;
  title: string;
  category: string | null;
  priority: Priority;
  /** Bills only. */
  amount: number | null;
  dueDate: string | null;
  notes: string | null;
  /** Minutes before it starts or is due. */
  reminders: number[];
  done: boolean;
  /** Local day it was completed, if done. */
  doneDate: string | null;
  /** Local day the task was added (YYYY-MM-DD), for "Added yesterday". */
  createdDate: string;
  /** A repeating task's earlier or later turn: shown, but can't be ticked. */
  fixed: boolean;
};

/** The columns a TodayTodo is built from. */
export const todoColumns = {
  id: todos.id,
  seriesId: todos.seriesId,
  title: todos.title,
  category: todos.category,
  priority: todos.priority,
  amount: todos.amount,
  dueDate: todos.dueDate,
  dueTime: todos.dueTime,
  startTime: todos.startTime,
  endTime: todos.endTime,
  notes: todos.notes,
  reminders: todos.reminders,
  createdAt: todos.createdAt,
  completedAt: todos.completedAt,
};

type TodoRow = Pick<typeof todos.$inferSelect, keyof typeof todoColumns>;
type SeriesRow = Omit<typeof todoSeries.$inferSelect, "userId">;
type TurnRow = { seriesId: number | null; date: string | null; amount: number | null };

/** Every series with its finished turns, by id. */
export type SeriesMap = Map<number, { series: TodoSeries; turns: DoneTurn[] }>;

const times = (r: TaskTimes): TaskTimes => ({
  dueTime: r.dueTime && toHM(r.dueTime),
  startTime: r.startTime && toHM(r.startTime),
  endTime: r.endTime && toHM(r.endTime),
});

// Everything but user_id: these rows are sent to the browser.
const seriesColumns: Omit<ReturnType<typeof getTableColumns<typeof todoSeries>>, "userId"> = (() => {
  const { userId, ...rest } = getTableColumns(todoSeries);
  void userId;
  return rest;
})();

export const seriesQuery = (userId: string) =>
  getDb().select(seriesColumns).from(todoSeries).where(eq(todoSeries.userId, userId)).orderBy(asc(todoSeries.id));

/**
 * Finished turns, to know which are still open. A bill needs all of them; a
 * task only its current turn, which is at most a year back.
 */
export const turnsQuery = (userId: string, today: string) =>
  getDb()
    .select({ seriesId: todos.seriesId, date: todos.dueDate, amount: todos.amount })
    .from(todos)
    .innerJoin(todoSeries, eq(todos.seriesId, todoSeries.id))
    .where(
      and(
        eq(todos.userId, userId),
        or(eq(sql`lower(trim(${todoSeries.category}))`, BILLS.toLowerCase()), gte(todos.dueDate, addDays(today, -366))),
      ),
    );

export function toSeriesMap(rows: SeriesRow[], turnRows: TurnRow[], timeZone: string): SeriesMap {
  const map: SeriesMap = new Map();
  for (const { createdAt, repeat, ...row } of rows) {
    map.set(row.id, {
      series: {
        ...row,
        ...times(row),
        repeat: repeat as Exclude<Repeat, "none">, // CHECK on the table
        createdDate: localDate(timeZone, createdAt),
      },
      turns: [],
    });
  }
  for (const { seriesId, date, amount } of turnRows) {
    if (seriesId !== null && date !== null) map.get(seriesId)?.turns.push({ date, amount });
  }
  return map;
}

export function toTodayTodo(row: TodoRow, map: SeriesMap, today: string, timeZone: string): TodayTodo {
  const { completedAt, createdAt, seriesId, ...t } = row;
  const from = seriesId !== null && t.dueDate !== null ? map.get(seriesId) : undefined;
  const series = from ? seriesInfo(from.series, from.turns, t.dueDate!, today) : null;
  return {
    ...t,
    ...times(t),
    key: from ? turnKey(from.series.id, t.dueDate!) : `t${t.id}`,
    series,
    done: completedAt !== null,
    doneDate: completedAt && localDate(timeZone, completedAt),
    createdDate: localDate(timeZone, createdAt),
    fixed: series !== null && isFixed(series, t.dueDate!, today),
  };
}

/**
 * Today's list: every open todo, the open turns of repeating tasks, and what
 * was completed since local midnight (it stays in place, struck through, until
 * the day ends). Oldest first so rows don't jump around when one is checked.
 */
export async function getTodayTodos(user: AppUser, now: Date = new Date()): Promise<TodayTodo[]> {
  const tz = user.timeZone;
  const today = localDate(tz, now);
  const dayStart = startOfLocalDay(today, tz);
  const [rows, seriesRows, turnRows] = await getDb().batch([
    getDb()
      .select(todoColumns)
      .from(todos)
      .where(and(eq(todos.userId, user.id), or(isNull(todos.completedAt), gte(todos.completedAt, dayStart))))
      .orderBy(asc(todos.createdAt), asc(todos.id)),
    seriesQuery(user.id),
    turnsQuery(user.id, today),
  ]);
  const map = toSeriesMap(seriesRows, turnRows, tz);
  return [
    ...rows.map((row) => toTodayTodo(row, map, today, tz)),
    ...[...map.values()].flatMap(({ series, turns }) => openTurnsForToday(series, turns, today)),
  ];
}
