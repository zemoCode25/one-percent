// Validation for todo input coming from forms (Server Actions receive
// untrusted FormData). Pure, so it can be tested without a database.
import { BILLS, isBill, parseAmount } from "./bills";
import { isRealDate } from "./day";
import { parseReminders } from "./reminders";
import { isRepeat, type Repeat } from "./repeat";
import { taskTimeError, type TaskTimes } from "./task-time";

export const PRIORITIES = ["low", "medium", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];

/** Chips offered in the Add Todo sheet. `todos.category` is free text. */
export const DEFAULT_CATEGORIES = ["Work", "Personal", "Health", "Admin", BILLS] as const;

export const LIMITS = { title: 200, category: 40, notes: 2000 } as const;

/** Times only come with a due date. */
export type TodoInput = TaskTimes & {
  title: string;
  category: string | null;
  priority: Priority;
  dueDate: string | null;
  /** Bills only. */
  amount: number | null;
  notes: string | null;
  /** Anything but "none" needs a due date: its first day. */
  repeat: Repeat;
  /** Minutes before it starts or is due; none without a due date. */
  reminders: number[];
};

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const text = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");

/** "HH:MM", with optional seconds (some browsers add them). */
export function isTime(s: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(s);
}

export function parseTodoInput(form: FormData): Parsed<TodoInput> {
  const title = text(form.get("title"));
  if (!title) return { ok: false, error: "Give the task a title." };
  if (title.length > LIMITS.title) return { ok: false, error: `Keep the title under ${LIMITS.title} characters.` };

  const category = text(form.get("category"));
  if (category.length > LIMITS.category) {
    return { ok: false, error: `Keep the category under ${LIMITS.category} characters.` };
  }

  const priorityRaw = text(form.get("priority")) || "medium";
  if (!(PRIORITIES as readonly string[]).includes(priorityRaw)) {
    return { ok: false, error: "Pick low, medium or high priority." };
  }

  const dueDate = text(form.get("dueDate"));
  if (dueDate && !isRealDate(dueDate)) return { ok: false, error: "That due date isn't a real date." };

  // Times and a repeat mean nothing without a day, so clearing the date clears them too.
  const time = (name: string) => (dueDate ? text(form.get(name)) : "");
  const raw = { dueTime: time("dueTime"), startTime: time("startTime"), endTime: time("endTime") };
  if (Object.values(raw).some((t) => t && !isTime(t))) return { ok: false, error: "That time isn't valid." };
  const times: TaskTimes = {
    dueTime: raw.dueTime.slice(0, 5) || null,
    startTime: raw.startTime.slice(0, 5) || null,
    endTime: raw.endTime.slice(0, 5) || null,
  };
  const timeError = taskTimeError(times);
  if (timeError) return { ok: false, error: timeError };

  const repeat = (dueDate && text(form.get("repeat"))) || "none";
  if (!isRepeat(repeat)) return { ok: false, error: "Pick how often it repeats." };
  // Turns are counted from the first day, so a mistyped year would mean thousands of them.
  if (repeat !== "none" && (dueDate < "2000-01-01" || dueDate > "2100-12-31")) {
    return { ok: false, error: "Check the year of that date." };
  }

  const amount = isBill(category) ? parseAmount(text(form.get("amount"))) : null;
  if (amount === undefined) return { ok: false, error: "That amount isn't valid." };

  const reminders = dueDate ? parseReminders(text(form.get("reminders")), Boolean(times.dueTime || times.startTime)) : [];
  if (!reminders) return { ok: false, error: "Pick one of the reminders." };

  const notes = text(form.get("notes"));
  if (notes.length > LIMITS.notes) return { ok: false, error: `Keep notes under ${LIMITS.notes} characters.` };

  return {
    ok: true,
    value: {
      title,
      category: category || null,
      priority: priorityRaw as Priority,
      dueDate: dueDate || null,
      ...times,
      amount,
      notes: notes || null,
      repeat,
      reminders,
    },
  };
}

/** Todo ids are positive integers (generated identity column). */
export function parseTodoId(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
