"use client";

import { NotebookPen, X } from "lucide-react";
import { useState, useTransition } from "react";
import { ToggleRow } from "@/components/toggle-row";
import { Button } from "@/components/ui/button";
import { DrawerClose, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import {
  EVENT_COLORS,
  LAST_MINUTE,
  defaultEnd,
  fromMinutes,
  toMinutes,
  type CalendarEvent,
  type EventColor,
} from "@/lib/calendar";
import { addDays } from "@/lib/day";
import { isBill, parseAmount } from "@/lib/bills";
import { EVENT_COLOR_LABEL, EVENT_FILL } from "@/lib/event-style";
import { defaultReminder } from "@/lib/push-client";
import { afterReminderSave } from "@/lib/reminder-prompt";
import { REMINDERS_AVAILABLE, keepReminders } from "@/lib/reminders";
import type { Repeat } from "@/lib/repeat";
import { NO_TIMES, taskTimeError, type TaskTimes } from "@/lib/task-time";
import { LIMITS } from "@/lib/todo-input";
import { cn } from "@/lib/utils";
import { createTodo } from "../todo-actions";
import { AmountField, CategoryPicker, Chip, ReminderPicker, RepeatPicker, TaskTimeFields } from "../todo-fields";
import { createEvent, updateEvent } from "./event-actions";

const eyebrow = "text-eyebrow text-muted-foreground uppercase";

// New event or task, and editing an event (DESIGN.md "11 · New event / task
// sheet"). Tasks are ordinary todos with a due date, so they show on Today too;
// a bill is a task in the Bills category.
export function EventForm({
  initial,
  today,
  onSaved,
}: {
  initial: CalendarEvent | { date: string; start: number };
  today: string;
  /** The day to show, or null to stay where we are. */
  onSaved: (date: string | null) => void;
}) {
  const editing = "id" in initial ? initial : null;
  const firstStart = "start" in initial ? initial.start : 540;
  const [kind, setKind] = useState<"event" | "task">("event");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [date, setDate] = useState(initial.date);
  const [allDay, setAllDay] = useState(editing !== null && editing.startTime === null);
  const [start, setStart] = useState(editing?.startTime ?? fromMinutes(firstStart));
  const [end, setEnd] = useState(editing?.endTime ?? fromMinutes(defaultEnd(firstStart)));
  // What Bills suggests applies until these are chosen.
  const [pickedRepeat, setRepeat] = useState<Repeat | null>(editing?.repeat ?? null);
  const [pickedTimes, setTimes] = useState<TaskTimes | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [color, setColor] = useState<EventColor>(editing?.color ?? "sage");
  // A new event starts with this phone's default; a task with none.
  const [picked, setReminders] = useState<number[] | null>(editing?.reminders ?? null);
  const [notes, setNotes] = useState(editing?.notes ?? "");
  const [showNotes, setShowNotes] = useState(Boolean(editing?.notes));
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();

  const isEvent = kind === "event";
  const bill = !isEvent && isBill(category);
  const repeat = pickedRepeat ?? (bill ? "monthly" : "none");
  // A task starts out due at the time that was tapped; a bill at no set time.
  const slot = start || fromMinutes(firstStart);
  const times = pickedTimes ?? (bill ? NO_TIMES : { ...NO_TIMES, dueTime: slot });
  const dueUntouched = times.dueTime === null || times.dueTime === slot;
  const backwards = isEvent && !allDay && start !== "" && end !== "" && end <= start;
  const missingTime = !allDay && (start === "" || end === "");
  const timesOk = isEvent
    ? !backwards && !missingTime
    : taskTimeError(times) === null && (!bill || parseAmount(amount) !== undefined);
  const timed = isEvent ? !allDay : times.dueTime !== null || times.startTime !== null;
  const chosen = picked ?? (isEvent && REMINDERS_AVAILABLE ? [defaultReminder()].filter((m) => m !== null) : []);
  const reminders = keepReminders(chosen, timed);
  const ready = title.trim() !== "" && date !== "" && timesOk;

  /** Moving the start keeps the event's length, or the hour it's given by default. */
  function moveStart(next: string) {
    if (next && start && end) {
      // A default end cut short by midnight gets its hour back.
      const byDefault = !editing && toMinutes(end) === defaultEnd(toMinutes(start));
      const length = byDefault ? 60 : Math.max(15, toMinutes(end) - toMinutes(start));
      setEnd(fromMinutes(Math.min(LAST_MINUTE, toMinutes(next) + length)));
    }
    setStart(next);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || saving) return;
    const form = new FormData();
    form.set("title", title);
    form.set("notes", notes);
    form.set("repeat", repeat);
    form.set("reminders", reminders.join());
    if (isEvent) {
      if (editing) form.set("id", String(editing.id));
      form.set("date", date);
      form.set("startTime", allDay ? "" : start);
      form.set("endTime", allDay ? "" : end);
      form.set("color", color);
    } else {
      form.set("dueDate", date);
      form.set("dueTime", times.dueTime ?? "");
      form.set("startTime", times.startTime ?? "");
      form.set("endTime", times.endTime ?? "");
      form.set("category", category ?? "");
      form.set("amount", amount);
    }
    setError(null);
    startSave(async () => {
      try {
        const result = isEvent
          ? await (editing ? updateEvent(form) : createEvent(form))
          : await createTodo(undefined, form);
        if (result?.ok) {
          onSaved(editing && repeat !== "none" ? null : date);
          void afterReminderSave(reminders, result.remindersFailed);
        } else setError(result?.error ?? "Couldn't save.");
      } catch {
        setError(`No connection. The ${kind} wasn't saved.`);
      }
    });
  }

  return (
    <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-gutter pb-5">
        <div className="flex items-center justify-between gap-3">
          <DrawerTitle className={eyebrow}>
            {editing ? "Edit" : "New"} {kind}
          </DrawerTitle>
          <DrawerClose
            type="button"
            aria-label="Close"
            className="grid size-10 flex-none place-items-center rounded-full bg-chip text-green"
          >
            <X className="size-[18px]" strokeWidth={2.4} />
          </DrawerClose>
        </div>
        <DrawerDescription className="sr-only">
          {editing?.repeat && editing.repeat !== "none"
            ? "Changes apply to every occurrence."
            : "Give it a title, a day and a time."}
        </DrawerDescription>

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={isEvent ? "Add title" : "What needs doing?"}
          aria-label="Title"
          autoComplete="off"
          data-sheet-autofocus={editing ? undefined : ""}
          maxLength={LIMITS.title}
          enterKeyHint="done"
          className="w-full border-0 border-b border-hair bg-transparent pt-1 pb-4 text-task outline-none placeholder:text-muted-2 focus:border-b-2 focus:border-green focus:pb-[15px]"
        />

        {!editing && (
          <Segment
            label="Type"
            className="mt-5"
            options={[
              ["event", "Event"],
              ["task", "Task"],
            ]}
            value={kind}
            onChange={setKind}
          />
        )}

        {!isEvent && (
          <>
            <p className={cn(eyebrow, "mt-5 mb-2")}>Category</p>
            <CategoryPicker value={category} onChange={setCategory} />
            {bill && <AmountField value={amount} onChange={setAmount} autoFocus />}
          </>
        )}

        <p className={cn(eyebrow, "mt-5")}>{repeat === "none" ? "Date" : bill ? "First due" : "First day"}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <div className="contents" role="radiogroup" aria-label="Date">
            <Chip on={date === today} onClick={() => setDate(today)}>
              Today
            </Chip>
            <Chip on={date === addDays(today, 1)} onClick={() => setDate(addDays(today, 1))}>
              Tomorrow
            </Chip>
          </div>
          <input
            type="date"
            required
            aria-label="Pick a date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={cn(
              "h-11 rounded-full border px-3.5 text-[16px] font-semibold outline-none",
              date !== today && date !== addDays(today, 1)
                ? "border-lime bg-lime text-on-lime"
                : "border-border-strong bg-card text-ink-soft",
            )}
          />
        </div>

        {isEvent ? (
          <>
            <ToggleRow label="All day" on={allDay} onToggle={() => setAllDay((v) => !v)} className="mt-4" />

            {!allDay && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <TimeField label="Starts" value={start} onChange={moveStart} />
                <TimeField label="Ends" value={end} onChange={setEnd} invalid={backwards} />
              </div>
            )}
            {backwards && (
              <p role="alert" className="mt-3 text-meta font-semibold text-destructive">
                The end has to be after the start.
              </p>
            )}
          </>
        ) : (
          <>
            <p className={cn(eyebrow, "mt-5 mb-2")}>Time</p>
            <TaskTimeFields
              value={times}
              onChange={setTimes}
              suggested={dueUntouched ? { start: slot, end: fromMinutes(defaultEnd(toMinutes(slot))) } : undefined}
            />
          </>
        )}

        <p className={cn(eyebrow, "mt-5 mb-2")}>Repeat</p>
        <RepeatPicker value={repeat} onChange={setRepeat} date={date} />

        {REMINDERS_AVAILABLE && <p className={cn(eyebrow, "mt-5 mb-2")}>Reminders</p>}
        <ReminderPicker value={chosen} onChange={setReminders} timed={timed} />

        {isEvent && (
          <>
            <p className={cn(eyebrow, "mt-5")}>Color</p>
            <div role="radiogroup" aria-label="Color" className="mt-2.5 flex gap-3">
              {EVENT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={color === c}
                  aria-label={EVENT_COLOR_LABEL[c]}
                  onClick={() => setColor(c)}
                  className={cn(
                    "relative size-9 rounded-full border border-green/10 after:absolute after:-inset-1",
                    EVENT_FILL[c],
                    color === c && "ring-2 ring-green ring-offset-2 ring-offset-card",
                  )}
                />
              ))}
            </div>
          </>
        )}

        <div className="mt-4">
          {showNotes ? (
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              aria-label="Notes"
              placeholder="Notes"
              autoFocus={!editing}
              maxLength={LIMITS.notes}
              rows={3}
              className="w-full resize-none rounded-field bg-field px-4 py-3 text-[16px] font-medium outline-none placeholder:text-muted-2"
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowNotes(true)}
              className="flex min-h-11 items-center gap-2.5 text-[15px] font-bold text-green-soft"
            >
              <NotebookPen className="size-[18px]" />
              Add notes
            </button>
          )}
        </div>
      </div>

      {/* Footer stays put, so a failed save is always visible */}
      <div className="border-t border-hair bg-card px-gutter pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        {error && (
          <p role="alert" className="mb-2 text-meta font-semibold text-destructive">
            {error}
          </p>
        )}
        <Button
          type="submit"
          disabled={!ready || saving}
          className="h-primary w-full rounded-full text-row font-bold disabled:bg-disabled disabled:text-muted-2 disabled:opacity-100"
        >
          {saving ? "Saving…" : editing ? "Save changes" : isEvent ? "Add Event" : "Add Task"}
        </Button>
      </div>
    </form>
  );
}

function Segment<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("flex gap-1 rounded-full bg-field p-1", className)}>
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          onClick={() => onChange(key)}
          className={cn(
            "h-10 flex-1 rounded-full text-[14px] font-semibold text-muted-foreground transition-colors",
            value === key && "bg-thumb font-bold text-green shadow-[0_1px_3px_rgb(var(--shade)/.1)]",
          )}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function TimeField({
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
    <label className="min-w-0">
      <span className={eyebrow}>{label}</span>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, 5))}
        aria-invalid={invalid || undefined}
        className="mt-2 h-logger w-full min-w-0 rounded-field bg-field px-4 text-[18px] font-bold tabular-nums outline-none aria-invalid:ring-2 aria-invalid:ring-destructive max-[359px]:px-2.5 max-[359px]:text-[16px]"
      />
    </label>
  );
}
