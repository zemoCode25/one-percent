// When reminders go out and what they say. Pure (no database, no Next), so the
// server, the forms and the tests share it.
//
// A reminder is a number of minutes before something starts or is due. Without a
// time there is nothing to count back from, so it counts from 9:00 (Q14).
import { addDays, localDate, localInstant } from "./day";
import { occursOn, type Repeat } from "./repeat";

/** False until the notification keys are set up (.env.example); reminders are hidden then. */
export const REMINDERS_AVAILABLE = Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY);

export const REMINDER_MINUTES = [0, 5, 10, 30, 60, 1440] as const;
const DAY = 1440;
/** 9:00, for all-day events, tasks without a time, and bills. */
export const UNTIMED_MINUTE = 540;
/** 20:00: late enough to know, early enough to still do something. */
export const STREAK_MINUTE = 1200;
/** How far ahead reminders are queued. The daily job runs well inside it. */
export const PLAN_HOURS = 48;
export const SNOOZE_MINUTES = 10;

const CHIP: Record<number, string> = { 0: "At start", 5: "5 min", 10: "10 min", 30: "30 min", 60: "1 hr", 1440: "1 day" };
const UNTIMED_CHIP: Record<number, string> = { 0: "On the day, 9:00", 1440: "Day before, 9:00" };

/** The reminders offered for something with or without a time, with their chip labels. */
export function reminderChoices(timed: boolean): { minutes: number; label: string }[] {
  const labels = timed ? CHIP : UNTIMED_CHIP;
  return REMINDER_MINUTES.filter((m) => m in labels).map((minutes) => ({ minutes, label: labels[minutes] }));
}

/** Drops the ones that stop making sense when the time is turned off. */
export function keepReminders(reminders: number[], timed: boolean): number[] {
  return reminderChoices(timed)
    .map((c) => c.minutes)
    .filter((m) => reminders.includes(m));
}

/** "10,60" from a form → [10, 60]; null if any isn't on offer. */
export function parseReminders(raw: string, timed: boolean): number[] | null {
  const values = raw ? raw.split(",").map(Number) : [];
  if (!values.every((m) => (REMINDER_MINUTES as readonly number[]).includes(m))) return null;
  return keepReminders(values, timed);
}

/** "10 min before, 1 day before", or null with none. */
export function remindersText(reminders: number[], timed: boolean): string | null {
  const text = keepReminders(reminders, timed).map((m) =>
    !timed ? UNTIMED_CHIP[m] : m === 0 ? CHIP[0] : `${CHIP[m]} before`,
  );
  return text.length > 0 ? text.join(", ") : null;
}

/** The soonest one, for a list row: "10 min". */
export function shortReminder(reminders: number[], timed: boolean): string | null {
  const [first] = keepReminders(reminders, timed);
  if (first === undefined) return null;
  return timed ? CHIP[first] : first === 0 ? "9:00" : "Day before";
}

// ───────── Planning ─────────

export type ReminderKind = "event" | "task" | "series";
/** One day of an item: what Snooze and Mark done act on. */
export type ReminderTarget = { kind: ReminderKind; id: number; date: string };

/** Anything that can remind, in one shape. */
export type Remindable = {
  kind: ReminderKind;
  id: number;
  title: string;
  /** First (or only) day. */
  date: string;
  repeat: Repeat;
  /** Minutes since midnight; null = no time. */
  start: number | null;
  end: number | null;
  /** Its start is really when it's due. */
  due: boolean;
  reminders: number[];
  bill: boolean;
  /** Also reminds at 9:00 the day before and on the day, whatever was picked. */
  billAlerts: boolean;
};

/** When it starts on a day. */
export function startInstant(item: Remindable, date: string, timeZone: string): Date {
  return localInstant(date, item.start ?? UNTIMED_MINUTE, timeZone);
}

/** When each of its reminders goes out for one day. */
export function fireTimes(item: Remindable, date: string, timeZone: string): Date[] {
  const times = keepReminders(item.reminders, item.start !== null).map((m) =>
    // A day before is the same clock time, even when the clocks change in between.
    m === DAY
      ? startInstant(item, addDays(date, -1), timeZone)
      : new Date(startInstant(item, date, timeZone).getTime() - m * 60_000),
  );
  if (!item.billAlerts) return times;
  // One that was also picked goes out once.
  const own = new Set(times.map((t) => t.getTime()));
  const automatic = [date, addDays(date, -1)].map((d) => localInstant(d, UNTIMED_MINUTE, timeZone));
  return [...times, ...automatic.filter((t) => !own.has(t.getTime()))];
}

export type Planned = { date: string; fireAt: Date };

/** Its reminders after `now`, up to PLAN_HOURS ahead. */
export function planReminders(item: Remindable, timeZone: string, now: Date): Planned[] {
  const until = new Date(now.getTime() + PLAN_HOURS * 3_600_000);
  const planned: Planned[] = [];
  // One more day than the window: "1 day before" belongs to the day after it.
  const last = addDays(localDate(timeZone, until), 1);
  for (let date = localDate(timeZone, now); date <= last; date = addDays(date, 1)) {
    if (!occursOn(item, date)) continue;
    for (const fireAt of fireTimes(item, date, timeZone)) {
      if (fireAt > now && fireAt <= until) planned.push({ date, fireAt });
    }
  }
  return planned;
}

/** When the streak is checked, up to PLAN_HOURS ahead. */
export function planStreakChecks(timeZone: string, now: Date): Planned[] {
  const until = new Date(now.getTime() + PLAN_HOURS * 3_600_000);
  const today = localDate(timeZone, now);
  return [0, 1, 2]
    .map((n) => addDays(today, n))
    .map((date) => ({ date, fireAt: localInstant(date, STREAK_MINUTE, timeZone) }))
    .filter(({ fireAt }) => fireAt > now && fireAt <= until);
}

// ───────── What it says ─────────

const clock = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;

/** "In 10 min · 9:15–10:30", "Tomorrow · due 17:00", "Today". From the time it's really sent. */
export function reminderBody(item: Remindable, date: string, timeZone: string, now: Date): string {
  const today = localDate(timeZone, now);
  const day = date === today ? "Today" : date === addDays(today, 1) ? "Tomorrow" : date;
  if (item.start === null) return item.due ? `Due ${day.toLowerCase()}` : day;
  const time = item.due
    ? `due ${clock(item.start)}`
    : item.end === null
      ? clock(item.start)
      : `${clock(item.start)}–${clock(item.end)}`;
  const minutes = Math.round((startInstant(item, date, timeZone).getTime() - now.getTime()) / 60_000);
  if (minutes < 0) return time[0].toUpperCase() + time.slice(1);
  if (minutes === 0) return `Now · ${time}`;
  if (minutes < 60) return `In ${minutes} min · ${time}`;
  if (minutes === 60) return `In 1 hr · ${time}`;
  return `${day} · ${time}`;
}
