"use client";

import { Bell, CalendarDays, Check, Flag, NotebookPen, Repeat as RepeatIcon, RotateCcw, Tag, Trash2, X } from "lucide-react";
import { useActionState, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { formatMoney, isBill, parseAmount } from "@/lib/bills";
import { SnoozeButton } from "@/components/snooze-button";
import { addedLabel, dueLabel, dueQuickPicks, formatDay } from "@/lib/due";
import { afterReminderSave } from "@/lib/reminder-prompt";
import { REMINDERS_AVAILABLE, keepReminders } from "@/lib/reminders";
import type { Repeat } from "@/lib/repeat";
import { taskTimeError, taskTimeText, type TaskTimes } from "@/lib/task-time";
import { LIMITS, type Priority } from "@/lib/todo-input";
import type { TodayTodo } from "@/lib/todos";
import { cn } from "@/lib/utils";
import { updateTodo, type UpdateTodoState } from "./todo-actions";
import { AmountField, CategoryPicker, Chip, PrioritySegment, ReminderPicker, RepeatPicker, TaskTimeFields } from "./todo-fields";

const CONFIRM_MS = 3000;

// Task details sheet: view and edit in one place. Opened from a row's details
// button (or by pressing and holding the row). Every field is editable where
// it sits: tap the title to rename, pick a category, priority or due date,
// write notes; "Save changes" lights up once something differs. "Mark done"
// works without saving, and deleting takes a second tap to confirm.
// For a repeating task the fields are the task's own, and Mark done is for the
// turn that was tapped.
export function TaskSheet({
  todo,
  today,
  snooze = false,
  onClose,
  onToggle,
  onDelete,
}: {
  todo: TodayTodo | null;
  today: string;
  /** Opened from a notification, so it can be snoozed. */
  snooze?: boolean;
  onClose: () => void;
  onToggle: (todo: TodayTodo) => void;
  onDelete: (todo: TodayTodo) => void;
}) {
  return (
    <Drawer open={todo !== null} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent>
        {todo && (
          // Keyed on the task only: toggling done keeps unsaved edits.
          <TaskEditor
            key={todo.key}
            todo={todo}
            today={today}
            snooze={snooze}
            onClose={onClose}
            onToggle={onToggle}
            onDelete={onDelete}
          />
        )}
      </DrawerContent>
    </Drawer>
  );
}

function TaskEditor({
  todo,
  today,
  snooze,
  onClose,
  onToggle,
  onDelete,
}: {
  todo: TodayTodo;
  today: string;
  snooze: boolean;
  onClose: () => void;
  onToggle: (todo: TodayTodo) => void;
  onDelete: (todo: TodayTodo) => void;
}) {
  // A repeating task is edited as a whole, from its next turn.
  const { series } = todo;
  const saved = series ?? todo;
  const savedDate = series ? series.nextDate : todo.dueDate;
  const savedRepeat: Repeat = series?.repeat ?? "none";
  const wasBill = isBill(saved.category);

  const [title, setTitle] = useState(saved.title);
  const [category, setCategory] = useState<string | null>(saved.category);
  const [priority, setPriority] = useState<Priority>(saved.priority);
  const [amount, setAmount] = useState(saved.amount === null ? "" : String(saved.amount));
  const [dueDate, setDueDate] = useState<string | null>(savedDate);
  const [times, setTimes] = useState<TaskTimes>({
    dueTime: saved.dueTime,
    startTime: saved.startTime,
    endTime: saved.endTime,
  });
  const [repeat, setRepeat] = useState<Repeat>(savedRepeat);
  const [picked, setReminders] = useState(saved.reminders);
  const [notes, setNotes] = useState(saved.notes ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const titleRef = useRef<HTMLTextAreaElement>(null);

  const bill = isBill(category);
  const timed = times.dueTime !== null || times.startTime !== null;
  const reminders = dueDate ? keepReminders(picked, timed) : [];
  const amountValue = parseAmount(amount);
  // Moving the date, the repeat or in or out of Bills starts counting again
  // from the date shown; anything else keeps the original first day.
  const restarted = dueDate !== savedDate || repeat !== savedRepeat || (series !== null && bill !== wasBill);
  const dirty =
    title.trim() !== saved.title ||
    (category?.trim() || null) !== saved.category ||
    priority !== saved.priority ||
    restarted ||
    times.dueTime !== saved.dueTime ||
    times.startTime !== saved.startTime ||
    times.endTime !== saved.endTime ||
    (REMINDERS_AVAILABLE && reminders.join() !== saved.reminders.join()) ||
    (bill && amountValue !== saved.amount) ||
    (notes.trim() || null) !== saved.notes;
  const valid = title.trim() !== "" && amountValue !== undefined && taskTimeError(times) === null;

  const [state, formAction, pending] = useActionState<UpdateTodoState, FormData>(
    async (prev: UpdateTodoState, form: FormData) => {
      let result: UpdateTodoState;
      try {
        result = await updateTodo(prev, form);
      } catch {
        return { ok: false as const, error: "No connection. The changes weren't saved." };
      }
      if (result?.ok) {
        onClose();
        void afterReminderSave(reminders, result.remindersFailed);
      }
      return result;
    },
    undefined,
  );

  /** Times and a repeat need a day, so clearing the date clears them too. */
  function pickDate(date: string | null) {
    setDueDate(date);
    if (date !== null) return;
    setTimes({ dueTime: null, startTime: null, endTime: null });
    setRepeat("none");
  }

  // Grow the title field with its text (one line to start).
  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

  // The delete button arms for a few seconds, then disarms.
  useEffect(() => {
    if (!confirmDelete) return;
    const t = setTimeout(() => setConfirmDelete(false), CONFIRM_MS);
    return () => clearTimeout(t);
  }, [confirmDelete]);

  const due = dueDate ? dueLabel(dueDate, today, !series && todo.done) : null;
  const timeText = taskTimeText(times);
  const cost = todo.done ? todo.amount : amountValue;
  const doneWord = bill ? "Paid" : "Done";

  return (
    <form action={formAction} className="flex min-h-0 flex-1 flex-col">
      {series ? (
        <>
          <input type="hidden" name="seriesId" value={series.id} />
          <input type="hidden" name="turnDate" value={todo.dueDate ?? ""} />
        </>
      ) : (
        <input type="hidden" name="id" value={todo.id ?? ""} />
      )}
      <input type="hidden" name="dueDate" value={(series && !restarted ? series.firstDate : dueDate) ?? ""} />

      <div className="min-h-0 flex-1 overflow-y-auto px-gutter pb-5">
        {/* Status, when it was added, close */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-bold tracking-[0.06em] uppercase",
                todo.done ? "bg-lime-tint text-green" : "bg-field text-muted-foreground",
              )}
            >
              {todo.done && <Check className="size-3.5" strokeWidth={3} />}
              {!todo.done
                ? "Open"
                : todo.doneDate && todo.doneDate !== today
                  ? `${doneWord} ${formatDay(todo.doneDate)}`
                  : bill
                    ? "Paid"
                    : "Done today"}
            </span>
            <span className="truncate text-[13px] font-medium text-muted-foreground">
              {addedLabel(todo.createdDate, today)}
            </span>
          </div>
          <DrawerClose
            type="button"
            aria-label="Close"
            className="grid size-10 flex-none place-items-center rounded-full bg-chip text-green"
          >
            <X className="size-[18px]" strokeWidth={2.4} />
          </DrawerClose>
        </div>

        <DrawerTitle className="sr-only">{todo.title}</DrawerTitle>
        <DrawerDescription className="sr-only">
          View and edit this task. Changes are saved with Save changes.
        </DrawerDescription>

        {/* Title: edit in place */}
        <textarea
          ref={titleRef}
          name="title"
          rows={1}
          value={title}
          onChange={(e) => setTitle(e.target.value.replace(/\n/g, " "))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          maxLength={LIMITS.title}
          aria-label="Task title"
          enterKeyHint="done"
          className={cn(
            "mt-4 w-full resize-none overflow-hidden bg-transparent text-sheet break-words outline-none",
            "-mx-2 rounded-field px-2 py-1 transition-colors focus:bg-field",
            todo.done && "text-muted-2 line-through focus:no-underline",
          )}
        />

        {/* A bill: what it costs, when this one was due, what the last one was */}
        {bill && typeof cost === "number" && (
          <p className={cn("mt-1 text-[28px] leading-tight font-extrabold tracking-[-0.03em] tabular-nums", todo.done && "text-muted-2")}>
            {formatMoney(cost)}
          </p>
        )}
        {bill && series && todo.dueDate && (
          <p className="mt-1.5 text-meta text-muted-foreground">
            <span className={cn(!todo.done && todo.dueDate < today && "font-semibold text-destructive")}>
              {!todo.done && todo.dueDate < today ? "Overdue, was due" : "Due"} {formatDay(todo.dueDate)}
            </span>
            {series.lastPaid &&
              ` · Last paid ${series.lastPaid.amount === null ? "" : `${formatMoney(series.lastPaid.amount)} for `}${formatDay(series.lastPaid.date)}`}
          </p>
        )}

        {/* Done / not done, without saving */}
        {todo.fixed ? (
          <p className="mt-4 rounded-field bg-field px-4 py-3 text-meta text-muted-foreground">
            {todo.done
              ? "Done. The fields below are for the turns still to come."
              : todo.dueDate && `You can mark this one done from ${formatDay(todo.dueDate)}.`}
          </p>
        ) : (
        <button
          type="button"
          onClick={() => onToggle(todo)}
          className={cn(
            "mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full text-[16px] font-bold transition-colors",
            todo.done ? "border border-hair bg-card text-green" : "bg-lime-tint text-green ring-1 ring-lime-line",
          )}
        >
          {todo.done ? (
            <>
              <RotateCcw className="size-[18px]" strokeWidth={2.2} /> Mark as not {bill ? "paid" : "done"}
            </>
          ) : (
            <>
              <Check className="size-[18px]" strokeWidth={2.6} /> {bill ? "Mark as paid" : "Mark done"}
            </>
          )}
        </button>
        )}
        {snooze && !todo.done && todo.dueDate && (
          <SnoozeButton
            target={{ kind: series ? "series" : "task", id: series?.id ?? todo.id!, date: todo.dueDate }}
            className="mt-3"
          />
        )}

        {/* Details, grouped in one card */}
        <div className="mt-5 divide-y divide-hair rounded-card border border-hair bg-card">
          <Field icon={<Flag />} label="Priority">
            <PrioritySegment value={priority} onChange={setPriority} size="sm" />
          </Field>

          <Field
            icon={<CalendarDays />}
            label={series ? "Next due" : "Due date"}
            value={
              due ? (
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[13px] font-bold",
                    due.tone === "overdue" && "bg-destructive/10 text-destructive",
                    due.tone === "soon" && "bg-lime-tint text-green",
                    due.tone === "later" && "bg-field text-green",
                  )}
                >
                  {due.text}
                  {timeText && ` · ${timeText.replace("Due ", "")}`}
                </span>
              ) : (
                <span className="text-[14px] font-medium text-muted-foreground">None</span>
              )
            }
          >
            <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Due date">
              {dueQuickPicks(today).map((pick) => (
                <Chip
                  key={pick.label}
                  small
                  on={dueDate === pick.date}
                  onClick={() => pickDate(dueDate === pick.date ? null : pick.date)}
                >
                  {pick.label}
                </Chip>
              ))}
              <input
                type="date"
                aria-label="Pick a due date"
                value={dueDate ?? ""}
                onChange={(e) => pickDate(e.target.value || null)}
                className="h-10 rounded-full border border-border-strong bg-card px-3 text-[16px] font-semibold text-ink-soft outline-none"
              />
              {dueDate && (
                <button
                  type="button"
                  onClick={() => pickDate(null)}
                  className="h-10 px-2 text-[14px] font-bold text-green-soft"
                >
                  Clear
                </button>
              )}
            </div>
            {dueDate && (
              <div className="mt-3">
                <TaskTimeFields value={times} onChange={setTimes} small />
              </div>
            )}
          </Field>

          {dueDate && (
            <Field icon={<RepeatIcon />} label="Repeat">
              <RepeatPicker value={repeat} onChange={setRepeat} date={dueDate} small />
            </Field>
          )}

          {dueDate && REMINDERS_AVAILABLE && (
            <Field icon={<Bell />} label="Reminders">
              <ReminderPicker value={picked} onChange={setReminders} timed={timed} small />
            </Field>
          )}

          <Field icon={<Tag />} label="Category">
            <CategoryPicker value={category} onChange={setCategory} small />
            {bill && <AmountField value={amount} onChange={setAmount} autoFocus={!wasBill} />}
          </Field>

          <Field icon={<NotebookPen />} label="Notes">
            <textarea
              name="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes"
              aria-label="Notes"
              maxLength={LIMITS.notes}
              rows={3}
              className="w-full resize-none rounded-field bg-field px-4 py-3 text-[16px] font-medium outline-none placeholder:text-muted-2"
            />
          </Field>
        </div>

        {state && !state.ok && (
          <p role="alert" className="mt-3 text-meta text-destructive">
            {state.error}
          </p>
        )}
      </div>

      {/* Footer stays put while the details scroll */}
      <div className="flex items-center gap-3 border-t border-hair bg-card px-gutter pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        <button
          type="button"
          onClick={() => (confirmDelete ? onDelete(todo) : setConfirmDelete(true))}
          aria-label={confirmDelete ? `Tap again to delete ${series ? "every turn of " : ""}this task` : "Delete task"}
          className={cn(
            "flex h-primary flex-none items-center justify-center gap-2 rounded-full font-bold transition-all",
            confirmDelete
              ? "bg-destructive px-5 text-[16px] text-white"
              : "w-primary bg-destructive/10 text-destructive",
          )}
        >
          <Trash2 className="size-5" strokeWidth={2.2} />
          {confirmDelete && (series ? "Delete all?" : "Delete?")}
        </button>
        <Button
          type="submit"
          disabled={!dirty || !valid || pending}
          className="h-primary flex-1 rounded-full text-row font-bold disabled:bg-[#ECECE7] disabled:text-muted-2 disabled:opacity-100"
        >
          {pending ? "Saving…" : dirty ? "Save changes" : "No changes"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  icon,
  label,
  value,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  value?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="px-4 py-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <span className="flex flex-none items-center gap-2 text-[15px] font-bold text-green [&_svg]:size-[18px] [&_svg]:stroke-[2.1] [&_svg]:text-muted-foreground">
          {icon}
          {label}
        </span>
        {value}
      </div>
      {children}
    </div>
  );
}
