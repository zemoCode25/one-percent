"use client";

import { CalendarDays, NotebookPen, Plus, X } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { fabClass } from "@/components/fab";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { isBill } from "@/lib/bills";
import { afterReminderSave } from "@/lib/reminder-prompt";
import { REMINDERS_AVAILABLE, keepReminders } from "@/lib/reminders";
import type { Repeat } from "@/lib/repeat";
import { NO_TIMES, taskTimeError } from "@/lib/task-time";
import { LIMITS, type Priority } from "@/lib/todo-input";
import { createTodo, type CreateTodoState } from "./todo-actions";
import { AmountField, CategoryPicker, PrioritySegment, ReminderPicker, RepeatPicker, TaskTimeFields } from "./todo-fields";

// The lime FAB and Add Todo sheet (Impeccable v2): title input leads directly
// beside the close button (no redundant kicker), tinted category icons,
// pastel priority segment, and expandable due date / notes. A due date brings
// times and a repeat; picking Bills suggests one due today, every month.
export function AddTodoSheet({ today, raised = false }: { today: string; raised?: boolean }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [priority, setPriority] = useState<Priority>("medium");
  const [amount, setAmount] = useState("");
  const [times, setTimes] = useState(NO_TIMES);
  // Undefined until chosen, so what Bills suggests goes away with the category.
  const [pickedDue, setPickedDue] = useState<string | undefined>();
  const [pickedRepeat, setPickedRepeat] = useState<Repeat | undefined>();
  const [reminders, setReminders] = useState<number[]>([]);
  const [showNotes, setShowNotes] = useState(false);
  const bill = isBill(category);
  const dueDate = pickedDue ?? (bill ? today : null);
  const timed = times.dueTime !== null || times.startTime !== null;
  const repeat = pickedRepeat ?? (bill ? "monthly" : "none");
  const formRef = useRef<HTMLFormElement>(null);

  function reset() {
    setTitle("");
    setCategory(null);
    setFormKey((k) => k + 1);
    setPriority("medium");
    setAmount("");
    setTimes(NO_TIMES);
    setPickedDue(undefined);
    setPickedRepeat(undefined);
    setReminders([]);
    setShowNotes(false);
    formRef.current?.reset();
  }

  const [state, formAction, pending] = useActionState<CreateTodoState, FormData>(
    async (prev: CreateTodoState, form: FormData) => {
      let result: CreateTodoState;
      try {
        result = await createTodo(prev, form);
      } catch {
        return { ok: false as const, error: "No connection. The task wasn't added." };
      }
      if (result?.ok) {
        setOpen(false);
        void afterReminderSave(dueDate ? keepReminders(reminders, timed) : [], result.remindersFailed);
        reset();
      }
      return result;
    },
    undefined,
  );

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        aria-label="Add task"
        className={fabClass(raised)}
      >
        <Plus className="size-[26px]" strokeWidth={2.4} />
      </DrawerTrigger>

      <DrawerContent>
        <form
          ref={formRef}
          action={formAction}
          className="overflow-y-auto px-gutter pb-[calc(env(safe-area-inset-bottom)+24px)]"
        >
          <DrawerTitle className="sr-only">New task</DrawerTitle>
          <DrawerDescription className="sr-only">Add a task to today&apos;s list.</DrawerDescription>

          <div className="flex items-start justify-between gap-3">
            <input
              name="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs doing?"
              aria-label="Task title"
              autoComplete="off"
              data-sheet-autofocus=""
              maxLength={LIMITS.title}
              enterKeyHint="done"
              className="min-w-0 flex-1 border-0 border-b border-hair bg-transparent pt-1 pb-4 text-task outline-none placeholder:text-muted-2 focus:border-b-2 focus:border-green focus:pb-[15px]"
            />
            <DrawerClose
              type="button"
              aria-label="Close"
              className="grid size-10 flex-none place-items-center rounded-full bg-chip text-green transition-transform active:scale-95"
            >
              <X className="size-[18px]" strokeWidth={2.4} />
            </DrawerClose>
          </div>

          <p className="mt-5 text-eyebrow text-muted-foreground uppercase">Category</p>
          <div className="mt-2">
            <CategoryPicker key={formKey} value={category} onChange={setCategory} />
            {bill && <AmountField value={amount} onChange={setAmount} autoFocus />}
          </div>

          <p className="mt-5 mb-2 text-eyebrow text-muted-foreground uppercase">Priority</p>
          <PrioritySegment value={priority} onChange={setPriority} />

          <div className="mt-4 flex flex-col">
            <RowLink icon={<CalendarDays />} onClick={() => setPickedDue(today)} hidden={dueDate !== null}>
              Add due date
            </RowLink>
            {dueDate !== null && (
              <div className="mb-3">
                <p className="mb-2 text-eyebrow text-muted-foreground uppercase">
                  {repeat === "none" ? "Due date" : bill ? "First due" : "First day"}
                </p>
                <input
                  type="date"
                  name="dueDate"
                  aria-label="Due date"
                  value={dueDate}
                  onChange={(e) => setPickedDue(e.target.value)}
                  className="mb-3 h-12 w-full rounded-field bg-field px-4 text-[16px] font-semibold outline-none"
                />
                {dueDate !== "" && (
                  <>
                    <TaskTimeFields value={times} onChange={setTimes} small />
                    <p className="mt-5 mb-2 text-eyebrow text-muted-foreground uppercase">Repeat</p>
                    <RepeatPicker value={repeat} onChange={setPickedRepeat} date={dueDate} small />
                    {REMINDERS_AVAILABLE && (
                      <p className="mt-5 mb-2 text-eyebrow text-muted-foreground uppercase">Reminders</p>
                    )}
                    <ReminderPicker value={reminders} onChange={setReminders} timed={timed} small />
                  </>
                )}
              </div>
            )}
            <RowLink icon={<NotebookPen />} onClick={() => setShowNotes(true)} hidden={showNotes}>
              Add notes
            </RowLink>
            {showNotes && (
              <textarea
                name="notes"
                aria-label="Notes"
                placeholder="Notes"
                autoFocus
                maxLength={LIMITS.notes}
                rows={3}
                className="mb-2 w-full resize-none rounded-field bg-field px-4 py-3 text-[16px] font-medium outline-none"
              />
            )}
          </div>

          {state && !state.ok && (
            <p role="alert" className="mt-3 text-meta text-destructive">
              {state.error}
            </p>
          )}

          <Button
            type="submit"
            disabled={!title.trim() || pending || (Boolean(dueDate) && taskTimeError(times) !== null)}
            className="mt-5 h-primary w-full rounded-full text-row font-bold disabled:bg-[#ECECE7] disabled:text-muted-2 disabled:opacity-100"
          >
            {pending ? "Adding…" : "Add Task"}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}

function RowLink({
  icon,
  onClick,
  hidden,
  children,
}: {
  icon: React.ReactNode;
  onClick: () => void;
  hidden: boolean;
  children: React.ReactNode;
}) {
  if (hidden) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[44px] items-center gap-2.5 text-[15px] font-bold text-green-soft [&_svg]:size-[18px]"
    >
      {icon}
      {children}
    </button>
  );
}
