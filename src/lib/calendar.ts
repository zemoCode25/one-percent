// Calendar logic: which items land on a day, how overlapping boxes share a
// column, and what each view shows. Pure (no database, no Next), so the
// client and the tests use it as is.
//
// Dates are local YYYY-MM-DD strings; times are minutes since local midnight.
import { addDays, dayOfWeek, isRealDate } from "./day";
import { formatDay } from "./due";
import { daysBetween, occursOn, type Repeat } from "./repeat";
import type { TodayTodo } from "./todos";
import { SPLIT_LABEL, type Schedule, type Split } from "./training";

export const VIEWS = ["day", "3day", "month", "list"] as const;
export type CalendarView = (typeof VIEWS)[number];

export const EVENT_COLORS = ["sage", "stone", "sand", "mist"] as const;
export type EventColor = (typeof EVENT_COLORS)[number];

export const LIST_DAYS = 14;
export const SLOT_MINUTES = 30;
/** Short items are drawn at least this tall so their title is readable. */
export const MIN_BOX_MINUTES = 25;
/** How long a task with only a due time is drawn. */
const TASK_MINUTES = 30;
const DAY_MINUTES = 1440;
/** 23:59: events end on the day they start. */
export const LAST_MINUTE = DAY_MINUTES - 1;

export type CalendarEvent = {
  id: number;
  title: string;
  notes: string | null;
  /** First (or only) day. */
  date: string;
  /** "HH:MM"; both null = all day. */
  startTime: string | null;
  endTime: string | null;
  repeat: Repeat;
  color: EventColor;
  /** Minutes before the start. */
  reminders: number[];
};

export type CalendarSession = {
  id: number;
  date: string;
  split: Split;
  active: boolean;
  start: number;
  /** Null while the session runs. */
  end: number | null;
};

export type CalendarData = {
  /** First and last loaded day. */
  from: string;
  to: string;
  events: CalendarEvent[];
  todos: TodayTodo[];
  sessions: CalendarSession[];
  schedule: Schedule;
};

/** The current local day and minute. */
export type Now = { today: string; minute: number };

type Timed = { start: number; end: number };
type Untimed = { start: null; end: null };
export type CalendarItem = { key: string; date: string; title: string } & (
  | ({ kind: "event"; event: CalendarEvent } & (Timed | Untimed))
  | ({ kind: "task"; todo: TodayTodo } & (Timed | Untimed))
  | ({ kind: "split"; split: Split | null; done: boolean } & Untimed)
  | ({ kind: "work"; session: CalendarSession } & Timed)
);
export type TimedItem = Extract<CalendarItem, Timed>;

// ───────── Times ─────────

/** "09:05:00" (Postgres) or "09:05" → "09:05". The one place times are shortened. */
export function toHM(time: string): string {
  return time.slice(0, 5);
}

/** "09:05" → 545. */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** 545 → "09:05", for time inputs and the database. */
export function fromMinutes(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** 545 → "9:05", for labels. */
export function formatMinutes(minutes: number): string {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

export function formatTimeRange(start: number, end: number): string {
  return `${formatMinutes(start)}–${formatMinutes(end)}`;
}

/** The next half hour after now. From 23:30 that's midnight, tomorrow. */
export function nextSlot(now: Now): { date: string; start: number } {
  const start = (Math.floor(now.minute / SLOT_MINUTES) + 1) * SLOT_MINUTES;
  return start < DAY_MINUTES ? { date: now.today, start } : { date: addDays(now.today, 1), start: 0 };
}

/** Where a new event ends: an hour after it starts, but on the same day. */
export function defaultEnd(start: number): number {
  return Math.min(LAST_MINUTE, start + 60);
}

/** "Now", "in 19 min", "in 2 h", "in 1 h 5 min". */
export function untilLabel(start: number, minute: number): string {
  const mins = start - minute;
  if (mins <= 0) return "Now";
  if (mins < 60) return `in ${mins} min`;
  return `in ${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ""}`;
}

// ───────── Days ─────────

export function mondayOf(date: string): string {
  return addDays(date, -((dayOfWeek(date) + 6) % 7));
}

export function dateRange(from: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(from, i));
}

/** Monday to Sunday of the week containing a date. */
export function weekOf(date: string): string[] {
  return dateRange(mondayOf(date), 7);
}

/** The days a month grid shows: 4 to 6 full weeks, Monday first. */
export function monthGrid(date: string): string[] {
  const first = `${date.slice(0, 7)}-01`;
  const start = mondayOf(first);
  const last = addDays(shiftMonth(first, 1), -1);
  return dateRange(start, Math.ceil((daysBetween(start, last) + 1) / 7) * 7);
}

/** The first day of the month `months` away. */
export function shiftMonth(date: string, months: number): string {
  const [y, m] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + months, 1)).toISOString().slice(0, 10);
}

/** The date ‹ and › move to in each view. */
export function stepDate(view: CalendarView, date: string, direction: 1 | -1): string {
  if (view === "month") return shiftMonth(date, direction);
  return addDays(date, direction * { day: 1, "3day": 3, list: 7 }[view]);
}

/** First and last day a view needs, including the week strip. */
export function viewRange(view: CalendarView, date: string): { from: string; to: string } {
  if (view === "month") {
    const days = monthGrid(date);
    return { from: days[0], to: days[days.length - 1] };
  }
  if (view === "list") return { from: date, to: addDays(date, LIST_DAYS - 1) };
  const monday = mondayOf(date);
  const sunday = addDays(monday, 6);
  const end = view === "3day" ? addDays(date, 2) : date;
  return { from: monday, to: end > sunday ? end : sunday };
}

/**
 * The days to load around a date: every view of it, plus two weeks before and
 * four after, so moving nearby or switching view needs no request.
 */
export function loadWindow(date: string): { from: string; to: string } {
  const month = viewRange("month", date);
  const before = addDays(mondayOf(date), -14);
  const after = addDays(date, 27);
  return { from: before < month.from ? before : month.from, to: after > month.to ? after : month.to };
}

export function isLoaded(data: Pick<CalendarData, "from" | "to">, view: CalendarView, date: string): boolean {
  const need = viewRange(view, date);
  return need.from >= data.from && need.to <= data.to;
}

type Param = string | string[] | null | undefined;

/**
 * Reads ?view=&date=; anything unusable falls back to Day and today. A
 * repeated parameter counts once, as its first value: the page gets repeats as
 * an array and useSearchParams() gives only the first, and both have to land
 * on the same day or the screen waits for days that were never loaded.
 */
export function parseCalendarParams(
  params: { view?: Param; date?: Param },
  today: string,
): { view: CalendarView; date: string } {
  const first = (param: Param) => (Array.isArray(param) ? param[0] : param) ?? "";
  const date = first(params.date);
  const usable = isRealDate(date) && date >= "2000-01-01" && date <= "2100-12-31";
  return { view: VIEWS.find((v) => v === first(params.view)) ?? "day", date: usable ? date : today };
}

export function calendarHref(view: CalendarView, date: string): string {
  return `/calendar?view=${view}&date=${date}`;
}

// ───────── Items ─────────

/**
 * Everything on one day. The scheduled split shows on today and later only: a
 * past day shows the sessions that were logged and nothing about the ones
 * that weren't.
 */
export function itemsForDay(
  data: CalendarData,
  date: string,
  now: Now,
): { allDay: CalendarItem[]; timed: TimedItem[] } {
  const allDay: CalendarItem[] = [];
  const timed: TimedItem[] = [];
  const sessions = data.sessions.filter((s) => s.date === date);

  if (date >= now.today) {
    const split = data.schedule[dayOfWeek(date)] ?? null;
    allDay.push({
      kind: "split",
      key: `split:${date}`,
      date,
      title: split ? `${SPLIT_LABEL[split]} day` : "Rest day",
      start: null,
      end: null,
      split,
      done: split !== null && sessions.some((s) => !s.active),
    });
  }

  for (const event of data.events) {
    if (!occursOn(event, date)) continue;
    const base = { kind: "event" as const, key: `event:${event.id}:${date}`, date, title: event.title, event };
    if (event.startTime !== null && event.endTime !== null) {
      timed.push({ ...base, start: toMinutes(event.startTime), end: toMinutes(event.endTime) });
    } else {
      allDay.push({ ...base, start: null, end: null });
    }
  }

  for (const todo of data.todos) {
    if (todo.dueDate !== date) continue;
    const base = { kind: "task" as const, key: `task:${todo.key}`, date, title: todo.title, todo };
    if (todo.startTime !== null && todo.endTime !== null) {
      timed.push({ ...base, start: toMinutes(todo.startTime), end: toMinutes(todo.endTime) });
    } else if (todo.dueTime !== null) {
      const start = toMinutes(todo.dueTime);
      timed.push({ ...base, start, end: Math.min(DAY_MINUTES, start + TASK_MINUTES) });
    } else {
      allDay.push({ ...base, start: null, end: null });
    }
  }

  for (const session of sessions) {
    // A running session grows to now; one left running overnight fills its day.
    const end = session.end ?? (date === now.today ? now.minute : LAST_MINUTE);
    timed.push({
      kind: "work",
      key: `work:${session.id}`,
      date,
      title: `${SPLIT_LABEL[session.split]} session`,
      start: session.start,
      end: Math.max(session.start + 1, end),
      session,
    });
  }

  timed.sort((a, b) => a.start - b.start || b.end - a.end || a.key.localeCompare(b.key));
  return { allDay, timed };
}

/** Whether anything besides the workout schedule is on a day. */
export function hasPlans({ allDay, timed }: { allDay: CalendarItem[]; timed: TimedItem[] }): boolean {
  return timed.length > 0 || allDay.some((item) => item.kind !== "split");
}

/** Happening now, or over. Tasks are neither: they stay open until done. */
export function itemPhase(item: CalendarItem, now: Now): "past" | "live" | null {
  if (item.kind === "work") return item.session.active ? "live" : null;
  if (item.kind !== "event") return null;
  if (item.date !== now.today) return item.date < now.today ? "past" : null;
  if (item.start === null) return null;
  if (item.end <= now.minute) return "past";
  return item.start <= now.minute ? "live" : null;
}

export type UpNext = {
  item: TimedItem;
  state: "now" | "later" | "overdue";
  /** The time it's about: the start, or when a task is due. */
  at: number;
  due: boolean;
};

/**
 * What Today's card shows, from a day's items: an event on now, else a task
 * inside its timeframe, else whatever comes next, else the oldest overdue task.
 * After its timeframe a task waits for its due time, and is overdue once both
 * have passed. One with only a due time has no length (its box on the grid is
 * only drawn with one).
 */
export function upNext(timed: TimedItem[], minute: number): UpNext | null {
  let best: (UpNext & { rank: number }) | null = null;
  const offer = (rank: number, next: UpNext) => {
    if (!best || rank < best.rank || (rank === best.rank && next.at < best.at)) best = { ...next, rank };
  };
  for (const item of timed) {
    if (item.kind === "work" || (item.kind === "task" && item.todo.done)) continue;
    const framed = item.kind === "event" || item.todo.startTime !== null;
    const dueAt = item.kind === "task" && item.todo.dueTime !== null ? toMinutes(item.todo.dueTime) : null;
    if (framed && item.start <= minute && item.end > minute) {
      offer(item.kind === "event" ? 0 : 1, { item, state: "now", at: item.start, due: false });
    } else if (item.start >= minute) {
      offer(2, { item, state: item.start === minute ? "now" : "later", at: item.start, due: !framed });
    } else if (dueAt !== null && dueAt >= minute) {
      offer(2, { item, state: dueAt === minute ? "now" : "later", at: dueAt, due: true });
    } else if (item.kind === "task") {
      offer(3, { item, state: "overdue", at: dueAt ?? item.start, due: dueAt !== null });
    }
  }
  if (!best) return null;
  const { item, state, at, due }: UpNext = best;
  return { item, state, at, due };
}

// ───────── Overlap layout ─────────

export type Placed = {
  item: TimedItem;
  /** Drawn position in minutes, after the minimum height is applied. */
  top: number;
  bottom: number;
  col: number;
  cols: number;
  span: number;
};

/**
 * Places a day's timed items (sorted by start) side by side where they
 * overlap: each group of touching items takes the first free column, then
 * stretches right over columns that stay free for its whole length.
 */
export function layoutDay(items: TimedItem[]): Placed[] {
  const placed: Placed[] = [];
  let group: Placed[] = [];
  let columnEnds: number[] = [];

  const closeGroup = () => {
    for (const box of group) {
      box.cols = columnEnds.length;
      while (
        box.col + box.span < box.cols &&
        !group.some((o) => o.col === box.col + box.span && o.top < box.bottom && o.bottom > box.top)
      ) {
        box.span++;
      }
    }
    group = [];
    columnEnds = [];
  };

  for (const item of items) {
    // Late items move up rather than run past midnight.
    const top = Math.min(item.start, DAY_MINUTES - MIN_BOX_MINUTES);
    const bottom = Math.max(item.end, top + MIN_BOX_MINUTES);
    if (group.length > 0 && top >= Math.max(...columnEnds)) closeGroup();
    let col = columnEnds.findIndex((end) => end <= top);
    if (col === -1) col = columnEnds.length;
    columnEnds[col] = bottom;
    const box: Placed = { item, top, bottom, col, cols: 1, span: 1 };
    group.push(box);
    placed.push(box);
  }
  closeGroup();
  return placed;
}

// ───────── Labels ─────────

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

export const weekdayShort = (date: string) => format(date, { weekday: "short" });
export const dayNumber = (date: string) => Number(date.slice(8));
export const fullDate = (date: string) => format(date, { weekday: "long", day: "numeric", month: "long" });

/** The changing title and the small line above it. */
export function calendarHeading(view: CalendarView, date: string, today: string): { eyebrow: string; title: string } {
  const monthYear = format(date, { month: "long", year: "numeric" });
  switch (view) {
    case "day":
      return {
        eyebrow: date === today ? `Today · ${monthYear}` : monthYear,
        title: `${weekdayShort(date)} ${dayNumber(date)}`,
      };
    case "3day": {
      const end = addDays(date, 2);
      return { eyebrow: monthYear, title: `${dayNumber(date)}–${dayNumber(end)} ${format(end, { month: "short" })}` };
    }
    case "month":
      return { eyebrow: date.slice(0, 4), title: format(date, { month: "long" }) };
    case "list":
      return { eyebrow: `From ${relativeDay(date, today, "lower")}`, title: "Schedule" };
  }
}

/** "Today", "Tomorrow", "Yesterday" or "Thu 24 Dec". */
export function relativeDay(date: string, today: string, style: "title" | "lower" = "title"): string {
  const near = { "0": "Today", "1": "Tomorrow", "-1": "Yesterday" }[String(daysBetween(today, date))];
  if (near) return style === "lower" ? near.toLowerCase() : near;
  return formatDay(date);
}
