"use client";

import { Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import type { TodayTodo } from "@/lib/todos";

// Details for one task, opened by pressing and holding a row (a plain tap
// checks it, as in the design). Shows what the row can't fit (category,
// priority, due date, notes) and holds the destructive action, so deleting
// always takes a deliberate second step.
export function TaskSheet({
  todo,
  onClose,
  onDelete,
}: {
  todo: TodayTodo | null;
  onClose: () => void;
  onDelete: (todo: TodayTodo) => void;
}) {
  const meta = todo
    ? [
        todo.category,
        `${todo.priority[0].toUpperCase()}${todo.priority.slice(1)} priority`,
        todo.dueDate && `Due ${formatDue(todo.dueDate)}`,
        todo.done && "Done today",
      ].filter(Boolean)
    : [];

  return (
    <Drawer open={todo !== null} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent>
        {todo && (
          <div className="px-gutter pb-[calc(env(safe-area-inset-bottom)+28px)]">
            <div className="flex items-center justify-between">
              <p className="text-eyebrow text-muted-foreground uppercase">Task</p>
              <DrawerClose
                type="button"
                aria-label="Close"
                className="grid size-10 flex-none place-items-center rounded-full bg-chip text-green"
              >
                <X className="size-[18px]" strokeWidth={2.4} />
              </DrawerClose>
            </div>
            <DrawerTitle className="mt-3 text-sheet break-words">{todo.title}</DrawerTitle>
            <DrawerDescription className="mt-2 text-meta text-muted-foreground">{meta.join(" · ")}</DrawerDescription>
            {todo.notes && (
              <p className="mt-5 rounded-field bg-field px-4 py-3 text-[16px] font-medium whitespace-pre-wrap">
                {todo.notes}
              </p>
            )}
            <Button
              type="button"
              variant="destructive"
              onClick={() => onDelete(todo)}
              className="mt-7 h-primary w-full gap-2 rounded-full text-row font-bold"
            >
              <Trash2 className="size-[18px]" />
              Delete task
            </Button>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}

/** "2026-12-24" → "Thu 24 Dec" (a calendar date; no timezone involved). */
function formatDue(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}
