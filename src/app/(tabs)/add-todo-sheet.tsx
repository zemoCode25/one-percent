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

// The lime FAB and the Add Todo sheet (DESIGN.md "07 · Add Todo sheet"):
// eyebrow + close, a large borderless title input (auto-focused; Enter
// submits), category chips plus a dashed "+" for a custom one, a priority
// segmented control with a white thumb (an attribute, not a state, so no
// lime), "Add due date" / "Add notes" rows that expand inline, and "Add Task",
// disabled until the title has text.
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
        // Offline: keep the sheet open with what was typed.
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
          "fixed right-[26px] z-40 grid size-16 place-items-center rounded-full bg-lime text-green shadow-[0_12px_26px_-10px_rgba(90,170,40,.9)] transition-all active:scale-95",
          raised
            ? "bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+84px)]"
            : "bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+18px)]",
        )}
      >
        <Plus className="size-7" strokeWidth={2.4} />
      </DrawerTrigger>

      <DrawerContent>
        <form
          ref={formRef}
          action={formAction}
          className="overflow-y-auto px-gutter pb-[calc(env(safe-area-inset-bottom)+28px)]"
        >
          <div className="flex items-center justify-between">
            <DrawerTitle className="text-eyebrow text-muted-foreground uppercase">New task</DrawerTitle>
            <DrawerClose
              type="button"
              aria-label="Close"
              className="grid size-10 flex-none place-items-center rounded-full bg-chip text-green"
            >
              <X className="size-[18px]" strokeWidth={2.4} />
            </DrawerClose>
          </div>
          <DrawerDescription className="sr-only">Add a task to today&apos;s list.</DrawerDescription>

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
            className="w-full border-0 border-b border-hair bg-transparent pt-3 pb-[18px] text-task outline-none placeholder:text-[#7C7F78]"
          />

          <p className="mt-[22px] text-eyebrow text-muted-foreground uppercase">Category</p>
          <div className="mt-2.5">
            <CategoryPicker key={formKey} value={category} onChange={setCategory} />
          </div>

          <p className="mt-[22px] mb-2.5 text-eyebrow text-muted-foreground uppercase">Priority</p>
          <PrioritySegment value={priority} onChange={setPriority} />

          <div className="mt-[18px] flex flex-col">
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
            className="mt-[22px] h-primary w-full rounded-full text-row font-bold disabled:bg-[#ECECE7] disabled:text-[#B9BBB4] disabled:opacity-100"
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
      className="flex h-12 items-center gap-3 text-[16px] font-semibold text-green-soft [&_svg]:size-5"
    >
      {icon}
      {children}
    </button>
  );
}
