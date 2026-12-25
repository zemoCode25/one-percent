// Repeats, shared by events, repeating tasks and bills. Pure: dates are local
// YYYY-MM-DD strings.
import { dayOfWeek } from "./day";

export const REPEATS = ["none", "daily", "weekly", "biweekly", "monthly", "yearly"] as const;
export type Repeat = (typeof REPEATS)[number];

export const REPEAT_LABEL: Record<Repeat, string> = {
  none: "None",
  daily: "Daily",
  weekly: "Weekly",
  biweekly: "Bi-weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};

/** "Repeats every month". */
export const REPEAT_TEXT: Record<Exclude<Repeat, "none">, string> = {
  daily: "every day",
  weekly: "every week",
  biweekly: "every 2 weeks",
  monthly: "every month",
  yearly: "every year",
};

export function isRepeat(value: string): value is Repeat {
  return (REPEATS as readonly string[]).includes(value);
}

/** Whole days from one date to another. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

function lastDayOfMonth(date: string): number {
  const [y, m] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/**
 * Whether something that starts on `rule.date` falls on a day. Monthly and
 * yearly repeats keep the first date's day number; a month without it uses its
 * last day (31 Jan → 28 Feb → 31 Mar).
 */
export function occursOn(rule: { date: string; repeat: Repeat }, date: string): boolean {
  if (rule.repeat === "none" || date <= rule.date) return date === rule.date;
  switch (rule.repeat) {
    case "daily":
      return true;
    case "weekly":
      return dayOfWeek(date) === dayOfWeek(rule.date);
    case "biweekly":
      return daysBetween(rule.date, date) % 14 === 0;
    case "monthly":
    case "yearly":
      return (
        Number(date.slice(8)) === Math.min(Number(rule.date.slice(8)), lastDayOfMonth(date)) &&
        (rule.repeat === "monthly" || date.slice(5, 7) === rule.date.slice(5, 7))
      );
  }
}
