import { Check, Repeat } from "lucide-react";
import { isBill } from "@/lib/bills";
import type { TodayTodo } from "@/lib/todos";
import { cn } from "@/lib/utils";

/**
 * The round checkbox for a task. `size` is the circle; the tap area is larger.
 * A turn that can't be ticked shows a repeat icon instead, or its tick.
 */
export function TaskCheck({
  todo,
  onToggle,
  size,
  className,
}: {
  todo: TodayTodo;
  onToggle: (todo: TodayTodo) => void;
  size: "sm" | "md";
  className?: string;
}) {
  if (todo.fixed) {
    const Icon = todo.done ? Check : Repeat;
    return (
      <span aria-hidden className={cn("grid flex-none place-items-center", className)}>
        <span
          className={cn(
            "grid place-items-center rounded-full",
            size === "sm" ? "size-[15px]" : "size-[26px]",
            todo.done ? "bg-lime text-on-lime" : "text-muted-foreground",
          )}
        >
          <Icon
            className={todo.done ? (size === "sm" ? "size-[9px]" : "size-3.5") : size === "sm" ? "size-3" : "size-4"}
            strokeWidth={todo.done ? 3.2 : 2.2}
          />
        </span>
      </span>
    );
  }
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={todo.done}
      aria-label={`Mark ${todo.title} as ${todo.done ? "not " : ""}${isBill(todo.category) ? "paid" : "done"}`}
      onClick={() => onToggle(todo)}
      className={cn("grid flex-none place-items-center", className)}
    >
      <span
        aria-hidden
        className={cn(
          "grid place-items-center rounded-full text-on-lime",
          size === "sm" ? "size-[15px] border-[1.5px]" : "size-[26px] border-2",
          todo.done ? "border-lime bg-lime" : "border-ring-border bg-card",
        )}
      >
        {todo.done && <Check className={size === "sm" ? "size-[9px]" : "size-3.5"} strokeWidth={3.2} />}
      </span>
    </button>
  );
}
