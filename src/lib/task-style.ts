// Visual tokens and concise date/label helpers for Today's task cards and
// pickers (prototype Impeccable v2). Pure — safe for both client and server.
import { isBill } from "./bills";
import { addDays } from "./day";
import { formatDay } from "./due";
import { REPEAT_LABEL } from "./repeat";
import { taskTimeText } from "./task-time";
import type { Priority } from "./todo-input";
import type { TodayTodo } from "./todos";

export type CategoryTone = "blue" | "plum" | "teal" | "amber" | "stone";

const CATEGORY_TONES: Record<string, CategoryTone> = {
  work: "blue",
  personal: "plum",
  health: "teal",
  admin: "amber",
};

export function categoryToneOf(category: string | null): CategoryTone {
  if (!category) return "stone";
  return CATEGORY_TONES[category.trim().toLowerCase()] ?? "stone";
}

export const CATEGORY_TAG_CLASSES: Record<CategoryTone, string> = {
  blue: "bg-[var(--tone-blue-bg)] text-[var(--tone-blue-fg)]",
  plum: "bg-[var(--tone-plum-bg)] text-[var(--tone-plum-fg)]",
  teal: "bg-[var(--tone-teal-bg)] text-[var(--tone-teal-fg)]",
  amber: "bg-[var(--tone-amber-bg)] text-[var(--tone-amber-fg)]",
  stone: "bg-[var(--tone-stone-bg)] text-[var(--tone-stone-fg)]",
};

export const CATEGORY_ICON_COLOR: Record<CategoryTone, string> = {
  blue: "text-[var(--tone-blue-fg)]",
  plum: "text-[var(--tone-plum-fg)]",
  teal: "text-[var(--tone-teal-fg)]",
  amber: "text-[var(--tone-amber-fg)]",
  stone: "text-[var(--tone-stone-fg)]",
};

export const PRIORITY_ORDER: readonly Priority[] = ["high", "medium", "low"];

export const PRIORITY_LABEL: Record<Priority, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const PRIORITY_SHORT: Record<Priority, string> = {
  high: "High",
  medium: "Med",
  low: "Low",
};

export const PRIORITY_STYLES: Record<
  Priority,
  {
    pill: string;
    border: string;
    dot: string;
    headerText: string;
    divider: string;
    segActive: string;
  }
> = {
  high: {
    pill: "bg-[var(--pri-high-bg)] text-[var(--pri-high-fg)]",
    border: "border-[1.5px] border-[var(--pri-high-bd)]",
    dot: "bg-[var(--pri-high-dot)]",
    headerText: "text-[var(--pri-high-fg)]",
    divider: "bg-[var(--pri-high-bd)]",
    segActive:
      "bg-[var(--pri-high-bg)] text-[var(--pri-high-fg)] shadow-[inset_0_0_0_1px_var(--pri-high-bd)]",
  },
  medium: {
    pill: "bg-[var(--pri-med-bg)] text-[var(--pri-med-fg)]",
    border: "border-[1.5px] border-[var(--pri-med-bd)]",
    dot: "bg-[var(--pri-med-dot)]",
    headerText: "text-[var(--pri-med-fg)]",
    divider: "bg-[var(--pri-med-bd)]",
    segActive:
      "bg-[var(--pri-med-bg)] text-[var(--pri-med-fg)] shadow-[inset_0_0_0_1px_var(--pri-med-bd)]",
  },
  low: {
    pill: "bg-[var(--pri-low-bg)] text-[var(--pri-low-fg)]",
    border: "border-[1.5px] border-[var(--pri-low-bd)]",
    dot: "bg-[var(--pri-low-dot)]",
    headerText: "text-[var(--pri-low-fg)]",
    divider: "bg-[var(--pri-low-bd)]",
    segActive:
      "bg-[var(--pri-low-bg)] text-[var(--pri-low-fg)] shadow-[inset_0_0_0_1px_var(--pri-low-bd)]",
  },
};

/** Compact relative creation date: "Today", "1d ago", "3d ago". */
export function createdAgeShort(createdDate: string, today: string): string {
  if (createdDate >= today) return "Today";
  const a = Date.parse(`${createdDate}T00:00:00Z`);
  const b = Date.parse(`${today}T00:00:00Z`);
  const days = Math.round((b - a) / 86400000);
  if (!Number.isFinite(days) || days <= 0) return "Today";
  return `${days}d ago`;
}

export type InlineDue = { text: string; tone: "overdue" | "soon" | "later" };

type RowTodo = Pick<
  TodayTodo,
  "category" | "createdDate" | "done" | "dueDate" | "dueTime" | "startTime" | "endTime" | "series"
>;

/**
 * The small print on a task card: how old it is (or how often it repeats) and
 * when it's due: "Due today", "Due 17:00", "9:00–10:00 · due 17:00", "Tomorrow
 * 9:00", "Overdue". A late bill names its date, as two can be owed at once. The
 * age makes way when the due text is long.
 */
export function rowDates(todo: RowTodo, today: string): { age: string | null; due: InlineDue | null } {
  const { dueDate, done } = todo;
  const age = todo.series ? REPEAT_LABEL[todo.series.repeat] : createdAgeShort(todo.createdDate, today);
  if (!dueDate) return { age, due: null };
  const bill = isBill(todo.category);
  if (bill && done) return { age, due: { text: "Paid", tone: "later" } };
  if (dueDate < today && !done) {
    return bill
      ? { age: null, due: { text: `Overdue · ${formatDay(dueDate)}`, tone: "overdue" } }
      : { age, due: { text: "Overdue", tone: "overdue" } };
  }
  const tone = dueDate === today || dueDate === addDays(today, 1) ? "soon" : "later";
  const day = dueDate === today ? "today" : dueDate === addDays(today, 1) ? "tomorrow" : formatDay(dueDate);
  const time = taskTimeText(todo);
  if (!time) return { age, due: { text: `Due ${day}`, tone } };
  const text = dueDate === today ? time : `${day[0].toUpperCase()}${day.slice(1)} ${time.replace("Due ", "")}`;
  return { age: todo.dueTime && todo.startTime ? null : age, due: { text, tone } };
}
