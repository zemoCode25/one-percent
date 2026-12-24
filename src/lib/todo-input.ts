// Validation for todo input coming from forms (Server Actions receive
// untrusted FormData). Pure, so it can be tested without a database.
import { isRealDate } from "./day";

export const PRIORITIES = ["low", "medium", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];

/** Chips offered in the Add Todo sheet. `todos.category` is free text. */
export const DEFAULT_CATEGORIES = ["Work", "Personal", "Health", "Admin"] as const;

export const LIMITS = { title: 200, category: 40, notes: 2000 } as const;

export type TodoInput = {
  title: string;
  category: string | null;
  priority: Priority;
  dueDate: string | null;
  /** "HH:MM"; only with a due date. */
  dueTime: string | null;
  notes: string | null;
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

  // A time means nothing without its day, so clearing the date clears it too.
  const dueTime = dueDate ? text(form.get("dueTime")) : "";
  if (dueTime && !isTime(dueTime)) return { ok: false, error: "That time isn't valid." };

  const notes = text(form.get("notes"));
  if (notes.length > LIMITS.notes) return { ok: false, error: `Keep notes under ${LIMITS.notes} characters.` };

  return {
    ok: true,
    value: {
      title,
      category: category || null,
      priority: priorityRaw as Priority,
      dueDate: dueDate || null,
      dueTime: dueTime ? dueTime.slice(0, 5) : null,
      notes: notes || null,
    },
  };
}

/** Todo ids are positive integers (generated identity column). */
export function parseTodoId(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
