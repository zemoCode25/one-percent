// Validation for calendar events coming from forms (Server Actions receive
// untrusted FormData). Pure, so it can be tested without a database.
import { EVENT_COLORS, toHM, type CalendarEvent, type EventColor } from "./calendar";
import { isRealDate } from "./day";
import { parseReminders } from "./reminders";
import { isRepeat } from "./repeat";
import { LIMITS, isTime, type Parsed } from "./todo-input";

export type EventInput = Omit<CalendarEvent, "id">;

const text = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");

export function parseEventInput(form: FormData): Parsed<EventInput> {
  const title = text(form.get("title"));
  if (!title) return { ok: false, error: "Give the event a title." };
  if (title.length > LIMITS.title) return { ok: false, error: `Keep the title under ${LIMITS.title} characters.` };

  const date = text(form.get("date"));
  if (!isRealDate(date)) return { ok: false, error: "Pick a real date." };

  const start = text(form.get("startTime"));
  const end = text(form.get("endTime"));
  if (Boolean(start) !== Boolean(end)) return { ok: false, error: "Set both a start and an end, or make it all day." };
  if (start && (!isTime(start) || !isTime(end))) return { ok: false, error: "That time isn't valid." };
  if (start && toHM(end) <= toHM(start)) return { ok: false, error: "The end has to be after the start." };

  const repeat = text(form.get("repeat")) || "none";
  if (!isRepeat(repeat)) return { ok: false, error: "Pick how often it repeats." };

  const color = text(form.get("color")) || "sage";
  if (!(EVENT_COLORS as readonly string[]).includes(color)) return { ok: false, error: "Pick one of the colors." };

  const reminders = parseReminders(text(form.get("reminders")), Boolean(start));
  if (!reminders) return { ok: false, error: "Pick one of the reminders." };

  const notes = text(form.get("notes"));
  if (notes.length > LIMITS.notes) return { ok: false, error: `Keep notes under ${LIMITS.notes} characters.` };

  return {
    ok: true,
    value: {
      title,
      notes: notes || null,
      date,
      startTime: start ? toHM(start) : null,
      endTime: end ? toHM(end) : null,
      repeat,
      color: color as EventColor,
      reminders,
    },
  };
}
