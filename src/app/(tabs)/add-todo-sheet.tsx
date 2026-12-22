"use client";

import { CalendarDays, NotebookPen, Plus, X } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { LIMITS, type Priority } from "@/lib/todo-input";
import { cn } from "@/lib/utils";
import { createTodo, type CreateTodoState } from "./todo-actions";
import { CategoryPicker, PrioritySegment } from "./todo-fields";

// The lime FAB and Add Todo sheet (Impeccable v2): title input leads directly
// beside the close button (no redundant kicker), tinted category icons,
// pastel priority segment, and expandable due date / notes.
export function AddTodoSheet({ raised = false }: { raised?: boolean }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [priority, setPriority] = useState<Priority>("medium");
  const [showDue, setShowDue] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  function reset() {
    setTitle("");
    setCategory(null);
    setFormKey((k) => k + 1);
    setPriority("medium");
    setShowDue(false);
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
        className={cn(
          "fixed right-5 z-40 grid size-[60px] place-items-center rounded-full bg-lime text-green shadow-[0_12px_26px_-10px_rgba(90,170,40,.9)] transition-all active:scale-95",
          raised
            ? "bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+84px)]"
            : "bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+16px)]",
        )}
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
              autoFocus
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
          </div>

          <p className="mt-5 mb-2 text-eyebrow text-muted-foreground uppercase">Priority</p>
          <PrioritySegment value={priority} onChange={setPriority} />

          <div className="mt-4 flex flex-col">
            <RowLink icon={<CalendarDays />} onClick={() => setShowDue(true)} hidden={showDue}>
              Add due date
            </RowLink>
            {showDue && (
              <input
                type="date"
                name="dueDate"
                aria-label="Due date"
                autoFocus
                className="mb-2 h-12 w-full rounded-field bg-field px-4 text-[16px] font-semibold outline-none"
              />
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
            disabled={!title.trim() || pending}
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
