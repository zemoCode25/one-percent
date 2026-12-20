// Validation for todo input coming from forms (Server Actions receive
// untrusted FormData). Pure, so it can be tested without a database.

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
  notes: string | null;
};

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const text = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");

function isRealDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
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

  const notes = text(form.get("notes"));
  if (notes.length > LIMITS.notes) return { ok: false, error: `Keep notes under ${LIMITS.notes} characters.` };

  return {
    ok: true,
    value: {
      title,
      category: category || null,
      priority: priorityRaw as Priority,
      dueDate: dueDate || null,
      notes: notes || null,
    },
  };
}

/** Todo ids are positive integers (generated identity column). */
export function parseTodoId(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
