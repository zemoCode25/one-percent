"use client";

import { Briefcase, Check, Folder, Heart, Plus, Receipt, Tag, User } from "lucide-react";
import { useState } from "react";
import {
  CATEGORY_ICON_COLOR,
  PRIORITY_LABEL,
  PRIORITY_STYLES,
  categoryToneOf,
} from "@/lib/task-style";
import { isBill } from "@/lib/bills";
import { REMINDERS_AVAILABLE, keepReminders, reminderChoices } from "@/lib/reminders";
import { REPEATS, REPEAT_LABEL, type Repeat } from "@/lib/repeat";
import { moveFrameStart, taskTimeError, toggleDue, toggleFrame, type TaskTimes } from "@/lib/task-time";
import { DEFAULT_CATEGORIES, LIMITS, PRIORITIES, type Priority } from "@/lib/todo-input";
import { cn } from "@/lib/utils";

/** Icon matched to default categories (fallback: Tag for custom categories). */
export function CategoryIcon({
  category,
  className = "size-3.5",
  strokeWidth = 2.1,
}: {
  category: string | null;
  className?: string;
  strokeWidth?: number;
}) {
  const key = category?.trim().toLowerCase();
  if (key === "work") return <Briefcase className={className} strokeWidth={strokeWidth} aria-hidden />;
  if (key === "personal") return <User className={className} strokeWidth={strokeWidth} aria-hidden />;
  if (key === "health") return <Heart className={className} strokeWidth={strokeWidth} aria-hidden />;
  if (key === "admin") return <Folder className={className} strokeWidth={strokeWidth} aria-hidden />;
  if (isBill(category)) return <Receipt className={className} strokeWidth={strokeWidth} aria-hidden />;
  return <Tag className={className} strokeWidth={strokeWidth} aria-hidden />;
}

/** Category chips (radio group) with tinted icons + dashed "+" for a custom category. */
export function CategoryPicker({
  value,
  onChange,
  name = "category",
  small,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  name?: string;
  small?: boolean;
}) {
  const [customOpen, setCustomOpen] = useState(false);
  const isCustom = value !== null && !(DEFAULT_CATEGORIES as readonly string[]).includes(value);

  return (
    <>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
        {DEFAULT_CATEGORIES.map((c) => {
          const active = value === c;
          const tone = categoryToneOf(c);
          return (
            <Chip
              key={c}
              small={small}
              on={active}
              onClick={() => onChange(active ? null : c)}
              className={cn("inline-flex items-center gap-1.5", small ? "pr-3 pl-2.5" : "pr-3.5 pl-3")}
            >
              <CategoryIcon
                category={c}
                className={cn(small ? "size-3.5" : "size-[15px]", active ? "text-on-lime" : CATEGORY_ICON_COLOR[tone])}
              />
              {c}
            </Chip>
          );
        })}
        {isCustom && !customOpen && (
          <Chip
            small={small}
            on
            onClick={() => onChange(null)}
            className={cn("inline-flex items-center gap-1.5", small ? "pr-3 pl-2.5" : "pr-3.5 pl-3")}
          >
            <CategoryIcon category={value} className={cn(small ? "size-3.5" : "size-[15px]", "text-on-lime")} />
            {value}
          </Chip>
        )}
        <button
          type="button"
          aria-label="New category"
          aria-expanded={customOpen}
          onClick={() => setCustomOpen((v) => !v)}
          className={cn(
            "grid place-items-center rounded-full border border-dashed border-border-strong bg-card text-ink-soft transition-transform active:scale-95",
            small ? "size-10" : "size-11",
          )}
        >
          <Plus className="size-4" strokeWidth={2.2} />
        </button>
      </div>
      {customOpen && (
        <input
          aria-label="Custom category"
          placeholder="Category name"
          maxLength={LIMITS.category}
          autoFocus
          value={isCustom ? (value ?? "") : ""}
          onChange={(e) => onChange(e.target.value.trim() ? e.target.value : null)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              setCustomOpen(false);
            }
          }}
          onBlur={() => setCustomOpen(false)}
          className="mt-2.5 h-12 w-full rounded-field bg-field px-4 text-[16px] font-semibold outline-none"
        />
      )}
      <input type="hidden" name={name} value={value ?? ""} />
    </>
  );
}

/** Low / Medium / High with semantic pastel indicator dots & active tints. */
export function PrioritySegment({
  value,
  onChange,
  size = "md",
  name = "priority",
}: {
  value: Priority;
  onChange: (value: Priority) => void;
  size?: "sm" | "md";
  name?: string;
}) {
  return (
    <>
      <div className="flex gap-1 rounded-full bg-field p-1" role="radiogroup" aria-label="Priority">
        {PRIORITIES.map((p) => {
          const active = value === p;
          const st = PRIORITY_STYLES[p];
          return (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(p)}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-1.5 rounded-full font-semibold text-muted-foreground transition-colors",
                size === "md" ? "h-11 text-[15px]" : "h-10 text-[14px]",
                active && cn("font-bold", st.segActive),
              )}
            >
              <span aria-hidden className={cn("size-[7px] flex-none rounded-full", st.dot)} />
              {PRIORITY_LABEL[p]}
            </button>
          );
        })}
      </div>
      <input type="hidden" name={name} value={value} />
    </>
  );
}

/** What a bill costs. Optional: some change every month. */
export function AmountField({
  value,
  onChange,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <label className="mt-4 block">
      <span className="text-eyebrow text-muted-foreground uppercase">Amount · optional</span>
      <span className="mt-2 flex h-12 items-center gap-2 rounded-field bg-field px-4 text-[16px] font-semibold focus-within:ring-2 focus-within:ring-green">
        <span aria-hidden className="text-muted-foreground">
          ₱
        </span>
        <input
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          aria-label="Amount"
          placeholder="Leave empty if it varies"
          maxLength={16}
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 bg-transparent tabular-nums outline-none placeholder:font-medium placeholder:text-muted-2"
        />
      </span>
    </label>
  );
}

/** How often it repeats, for events and tasks alike. `date` is the first day. */
export function RepeatPicker({
  value,
  onChange,
  date,
  small,
}: {
  value: Repeat;
  onChange: (value: Repeat) => void;
  date: string;
  small?: boolean;
}) {
  const shortMonths = (value === "monthly" || value === "yearly") && Number(date.slice(8)) > 28;
  return (
    <>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Repeat">
        {REPEATS.map((r) => (
          <Chip key={r} small={small} on={value === r} onClick={() => onChange(r)}>
            {REPEAT_LABEL[r]}
          </Chip>
        ))}
      </div>
      {shortMonths && <p className="mt-2 text-meta text-muted-foreground">Shorter months use their last day.</p>}
      <input type="hidden" name="repeat" value={value} />
    </>
  );
}

/**
 * When to be reminded; any number of them. Without a time only the ones that
 * count from 9:00 are offered. Renders nothing until notifications are set up.
 */
export function ReminderPicker({
  value,
  onChange,
  timed,
  small,
}: {
  value: number[];
  onChange: (value: number[]) => void;
  timed: boolean;
  small?: boolean;
}) {
  if (!REMINDERS_AVAILABLE) return null;
  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Reminders">
        {reminderChoices(timed).map(({ minutes, label }) => (
          <Chip
            key={minutes}
            role="checkbox"
            small={small}
            on={value.includes(minutes)}
            onClick={() => onChange(value.includes(minutes) ? value.filter((m) => m !== minutes) : [...value, minutes])}
          >
            {label}
          </Chip>
        ))}
      </div>
      <input type="hidden" name="reminders" value={keepReminders(value, timed).join()} />
    </>
  );
}

/**
 * A task's times: "Due at" and "Timeframe" switch on separately, so it can have
 * either, both or neither.
 */
export function TaskTimeFields({
  value,
  onChange,
  suggested,
  small,
}: {
  value: TaskTimes;
  onChange: (value: TaskTimes) => void;
  /** The hour a new timeframe starts with, if there's one to suggest. */
  suggested?: { start: string; end: string };
  small?: boolean;
}) {
  const { dueTime, startTime, endTime } = value;
  const error = taskTimeError(value);
  const chip = (label: string, on: boolean, next: () => TaskTimes) => (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      onClick={() => onChange(next())}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold transition-all active:scale-95",
        small ? "h-10 pr-3.5 pl-3 text-[14px]" : "h-11 pr-4 pl-3.5 text-[15px]",
        on ? "border-lime bg-lime font-bold text-on-lime" : "border-border-strong bg-card text-ink-soft",
      )}
    >
      {on ? (
        <Check className="size-3.5" strokeWidth={2.8} aria-hidden />
      ) : (
        <Plus className="size-3.5" strokeWidth={2.4} aria-hidden />
      )}
      {label}
    </button>
  );
  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Time">
        {chip("Due at", dueTime !== null, () => toggleDue(value))}
        {chip("Timeframe", startTime !== null, () => toggleFrame(value, suggested))}
      </div>
      {startTime !== null && endTime !== null && (
        <div className="mt-3 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3">
          <TimeInput label="From" value={startTime} onChange={(t) => onChange(moveFrameStart(value, t))} />
          <TimeInput
            label="To"
            value={endTime}
            onChange={(t) => onChange({ ...value, endTime: t })}
            invalid={error !== null && endTime <= startTime}
          />
        </div>
      )}
      {dueTime !== null && (
        <div className="mt-3">
          <TimeInput
            label="Due at"
            value={dueTime}
            onChange={(t) => onChange({ ...value, dueTime: t })}
            invalid={error !== null && endTime !== null && startTime !== null && endTime > startTime}
          />
        </div>
      )}
      {error ? (
        <p role="alert" className="mt-3 text-meta font-semibold text-destructive">
          {error}
        </p>
      ) : (
        dueTime === null &&
        startTime === null && <p className="mt-2 text-meta text-muted-foreground">Any time that day.</p>
      )}
      <input type="hidden" name="dueTime" value={dueTime ?? ""} />
      <input type="hidden" name="startTime" value={startTime ?? ""} />
      <input type="hidden" name="endTime" value={endTime ?? ""} />
    </>
  );
}

function TimeInput({
  label,
  value,
  onChange,
  invalid,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}) {
  return (
    <label className="block min-w-0">
      <span className="text-eyebrow text-muted-foreground uppercase">{label}</span>
      <input
        type="time"
        value={value}
        // Clearing isn't a time; the chip turns it off.
        onChange={(e) => e.target.value && onChange(e.target.value.slice(0, 5))}
        aria-invalid={invalid || undefined}
        className="mt-1.5 h-12 w-full min-w-0 rounded-field bg-field px-4 text-[17px] font-bold tabular-nums outline-none aria-invalid:ring-2 aria-invalid:ring-destructive max-[359px]:px-2.5 max-[359px]:text-[16px]"
      />
    </label>
  );
}

export function Chip({
  on,
  onClick,
  children,
  small,
  className,
  role = "radio",
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
  small?: boolean;
  className?: string;
  role?: "radio" | "checkbox";
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={on}
      onClick={onClick}
      className={cn(
        "rounded-full border font-semibold transition-all active:scale-95",
        small ? "h-10 px-3.5 text-[14px]" : "h-11 px-4 text-[15px]",
        on ? "border-lime bg-lime font-bold text-on-lime" : "border-border-strong bg-card text-ink-soft",
        className,
      )}
    >
      {children}
    </button>
  );
}
