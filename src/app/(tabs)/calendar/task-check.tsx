import { Check } from "lucide-react";
import type { TodayTodo } from "@/lib/todos";
import { cn } from "@/lib/utils";

/** The round checkbox for a task. `size` is the circle; the tap area is larger. */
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
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={todo.done}
      aria-label={`Mark ${todo.title} as ${todo.done ? "not done" : "done"}`}
      onClick={() => onToggle(todo)}
      className={cn("grid flex-none place-items-center", className)}
    >
      <span
        aria-hidden
        className={cn(
          "grid place-items-center rounded-full text-green",
          size === "sm" ? "size-[15px] border-[1.5px]" : "size-[26px] border-2",
          todo.done ? "border-lime bg-lime" : "border-ring-border bg-card",
        )}
      >
        {todo.done && <Check className={size === "sm" ? "size-[9px]" : "size-3.5"} strokeWidth={3.2} />}
      </span>
    </button>
  );
}
