// Repeating tasks and bills. One row (todo_series) per task; its turns are
// worked out here, and only a finished turn is stored, as a completed todo.
// Pure, so it can be tested without a database.
import { isBill } from "./bills";
import { addDays } from "./day";
import { occursOn, type Repeat } from "./repeat";
import type { TodayTodo } from "./todos";
import type { Priority } from "./todo-input";
import type { TaskTimes } from "./task-time";

export type TodoSeries = TaskTimes & {
  id: number;
  title: string;
  category: string | null;
  priority: Priority;
  amount: number | null;
  notes: string | null;
  firstDate: string;
  repeat: Exclude<Repeat, "none">;
  /** Minutes before each turn. */
  reminders: number[];
  createdDate: string;
};

/** A finished turn: the day it was for and, for a bill, what was paid. */
export type DoneTurn = { date: string; amount: number | null };

/** What a turn carries about its series, for the task sheet. */
export type SeriesInfo = TodoSeries & {
  /** The turn an edit starts from: the oldest unpaid bill, or the current turn. */
  nextDate: string;
  /** A bill's last paid turn before this one. */
  lastPaid: DoneTurn | null;
};

/** Days before the due date a repeating bill shows on Today. */
const BILL_EARLY = 3;

const rule = (s: TodoSeries) => ({ date: s.firstDate, repeat: s.repeat });

export function seriesOccursOn(s: TodoSeries, date: string): boolean {
  return occursOn(rule(s), date);
}

function occurrences(s: TodoSeries, from: string, to: string): string[] {
  const days: string[] = [];
  for (let d = from > s.firstDate ? from : s.firstDate; d <= to; d = addDays(d, 1)) {
    if (seriesOccursOn(s, d)) days.push(d);
  }
  return days;
}

/** A task's turn now: the latest up to today, or the first if it hasn't started. */
export function currentTurn(s: TodoSeries, today: string): string {
  let d = today;
  while (d > s.firstDate && !seriesOccursOn(s, d)) d = addDays(d, -1);
  return d > s.firstDate ? d : s.firstDate;
}

/** The oldest due date that hasn't been paid. */
function nextUnpaid(s: TodoSeries, done: Set<string>): string {
  let d = s.firstDate;
  while (!seriesOccursOn(s, d) || done.has(d)) d = addDays(d, 1);
  return d;
}

/**
 * Whether a turn can't be ticked or unticked: a task's later turns, and its
 * earlier ones, which couldn't be ticked again. Bills can be paid any time.
 */
export function isFixed(s: SeriesInfo, date: string, today: string): boolean {
  return !isBill(s.category) && (date > today || date !== s.nextDate);
}

export function seriesInfo(s: TodoSeries, turns: DoneTurn[], date: string, today: string): SeriesInfo {
  const bill = isBill(s.category);
  const paid = bill ? turns.filter((t) => t.date < date).sort((a, b) => b.date.localeCompare(a.date)) : [];
  return {
    ...s,
    nextDate: bill ? nextUnpaid(s, new Set(turns.map((t) => t.date))) : currentTurn(s, today),
    lastPaid: paid[0] ?? null,
  };
}

/** Stable across ticking: the same turn before and after it has a row. */
export function turnKey(seriesId: number, date: string): string {
  return `s${seriesId}:${date}`;
}

function openTurn(s: TodoSeries, turns: DoneTurn[], date: string, today: string): TodayTodo {
  const series = seriesInfo(s, turns, date, today);
  return {
    key: turnKey(s.id, date),
    id: null,
    series,
    title: s.title,
    category: s.category,
    priority: s.priority,
    amount: isBill(s.category) ? s.amount : null,
    dueDate: date,
    dueTime: s.dueTime,
    startTime: s.startTime,
    endTime: s.endTime,
    notes: s.notes,
    reminders: s.reminders,
    done: false,
    doneDate: null,
    createdDate: s.createdDate,
    fixed: isFixed(series, date, today),
  };
}

/**
 * What a series puts on Today's list. A task shows its current turn, so a
 * missed one is replaced by the next instead of piling up. A bill shows every
 * unpaid due date up to three days ahead: it's still owed.
 */
export function openTurnsForToday(s: TodoSeries, turns: DoneTurn[], today: string): TodayTodo[] {
  const done = new Set(turns.map((t) => t.date));
  const days = isBill(s.category)
    ? occurrences(s, s.firstDate, addDays(today, s.repeat === "daily" ? 0 : BILL_EARLY))
    : [currentTurn(s, today)];
  return days.filter((d) => !done.has(d)).map((d) => openTurn(s, turns, d, today));
}

/** The unfinished turns the calendar shows: a bill's all, a task's from its current one on. */
export function openTurnsInRange(
  s: TodoSeries,
  turns: DoneTurn[],
  from: string,
  to: string,
  today: string,
): TodayTodo[] {
  const done = new Set(turns.map((t) => t.date));
  const start = isBill(s.category) ? from : [from, currentTurn(s, today)].sort()[1];
  return occurrences(s, start, to)
    .filter((d) => !done.has(d))
    .map((d) => openTurn(s, turns, d, today));
}

/** A repeating bill or task showing ahead of its day doesn't count toward today's percentage. */
export function countsToday(t: TodayTodo, today: string): boolean {
  return t.done || !t.series || t.dueDate === null || t.dueDate <= today;
}

// ───────── Changes on screen before the server answers ─────────

export type TodoChange = { type: "done"; key: string; done: boolean } | { type: "remove"; todo: TodayTodo };

/** Deleting a repeating task keeps the turns done on earlier days. */
export function applyTodoChange(list: TodayTodo[], change: TodoChange, today: string): TodayTodo[] {
  if (change.type === "done") {
    return list.map((t) => (t.key === change.key ? { ...t, done: change.done, doneDate: null } : t));
  }
  const { key, series } = change.todo;
  return list.filter((t) =>
    series ? t.series?.id !== series.id || (t.doneDate !== null && t.doneDate < today) : t.key !== key,
  );
}
