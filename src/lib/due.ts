// Due-date labels and quick picks for the task sheets. Pure (calendar dates
// as YYYY-MM-DD strings, no timezone math), so client components can use it;
// "today" is passed in from the server, which knows APP_TIMEZONE.
import { addDays, dayOfWeek } from "./day";

/** "2026-12-24" → "Thu 24 Dec". */
export function formatDay(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export type DueLabel = { text: string; tone: "overdue" | "soon" | "later" };

/** "Today", "Tomorrow", "Overdue · Mon 21 Dec" or "Thu 24 Dec". */
export function dueLabel(due: string, today: string, done = false): DueLabel {
  if (due === today) return { text: "Today", tone: "soon" };
  if (due === addDays(today, 1)) return { text: "Tomorrow", tone: "soon" };
  if (due < today && !done) return { text: `Overdue · ${formatDay(due)}`, tone: "overdue" };
  return { text: formatDay(due), tone: "later" };
}

/** Quick picks: today, tomorrow and next Monday (a week ahead on Mondays). */
export function dueQuickPicks(today: string): { label: string; date: string }[] {
  const toMonday = ((8 - dayOfWeek(today)) % 7) || 7;
  return [
    { label: "Today", date: today },
    { label: "Tomorrow", date: addDays(today, 1) },
    { label: "Next week", date: addDays(today, toMonday) },
  ];
}

/** "Added today", "Added yesterday" or "Added Mon 21 Dec". */
export function addedLabel(created: string, today: string): string {
  if (created === today) return "Added today";
  if (created === addDays(today, -1)) return "Added yesterday";
  return `Added ${formatDay(created)}`;
}
