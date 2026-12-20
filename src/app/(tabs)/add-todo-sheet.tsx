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
import { DEFAULT_CATEGORIES, LIMITS, PRIORITIES, type Priority } from "@/lib/todo-input";
import { cn } from "@/lib/utils";
import { createTodo, type CreateTodoState } from "./todo-actions";

// The lime FAB and the Add Todo sheet (DESIGN.md "07 · Add Todo sheet"):
// eyebrow + close, a large borderless title input (auto-focused; Enter
// submits), category chips plus a dashed "+" for a custom one, a priority
// segmented control with a white thumb (an attribute, not a state, so no
// lime), "Add due date" / "Add notes" rows that expand inline, and "Add Task",
// disabled until the title has text.
export function AddTodoSheet() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [priority, setPriority] = useState<Priority>("medium");
  const [showDue, setShowDue] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  function reset() {
    setTitle("");
    setCategory(null);
    setCustomOpen(false);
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

  const isCustom = category !== null && !(DEFAULT_CATEGORIES as readonly string[]).includes(category);

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        aria-label="Add task"
        className="fixed right-[26px] bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+18px)] z-40 grid size-16 place-items-center rounded-full bg-lime text-green shadow-[0_12px_26px_-10px_rgba(90,170,40,.9)] transition-transform active:scale-95"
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
          <div className="mt-2.5 flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
            {DEFAULT_CATEGORIES.map((c) => (
              <Chip key={c} on={category === c} onClick={() => setCategory(category === c ? null : c)}>
                {c}
              </Chip>
            ))}
            {isCustom && !customOpen && (
              <Chip on onClick={() => setCategory(null)}>
                {category}
              </Chip>
            )}
            <button
              type="button"
              aria-label="New category"
              aria-expanded={customOpen}
              onClick={() => setCustomOpen((v) => !v)}
              className="grid size-11 place-items-center rounded-full border border-dashed border-[#DFE1D8] bg-card text-[#55594F]"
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
              value={isCustom ? (category ?? "") : ""}
              onChange={(e) => setCategory(e.target.value.trim() ? e.target.value : null)}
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
          <input type="hidden" name="category" value={category ?? ""} />

          <p className="mt-[22px] mb-2.5 text-eyebrow text-muted-foreground uppercase">Priority</p>
          <div className="flex gap-1 rounded-full bg-field p-[5px]" role="radiogroup" aria-label="Priority">
            {PRIORITIES.map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={priority === p}
                onClick={() => setPriority(p)}
                className={cn(
                  "h-11 flex-1 rounded-full text-[16px] font-semibold text-muted-foreground capitalize transition-colors",
                  priority === p && "bg-card font-bold text-green shadow-[0_1px_3px_rgba(22,51,0,.1)]",
                )}
              >
                {p}
              </button>
            ))}
          </div>
          <input type="hidden" name="priority" value={priority} />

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

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={cn(
        "h-11 rounded-full border px-[18px] text-[16px] font-semibold transition-colors",
        on ? "border-lime bg-lime font-bold text-green" : "border-[#DFE1D8] bg-card text-[#55594F]",
      )}
    >
      {children}
    </button>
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
