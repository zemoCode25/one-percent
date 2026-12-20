"use client";

import { Check } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import type { TodayTodo } from "@/lib/todos";
import { cn } from "@/lib/utils";
import { completeTodo, uncompleteTodo, type TodoResult } from "./todo-actions";

const OFFLINE = "No connection. The change wasn't saved.";

// Today's tasks (DESIGN.md §5 "01 · Today"): a "Tasks" header with an
// "n of m" count that ticks when it changes, and one row per todo with a
// round check, the title and a category tag. Done rows are struck through in
// muted-2; high priority shows a small deep-green dot.
//
// Checking is optimistic: the row flips at once and the server action runs
// in a transition. If the save fails, the optimistic state is dropped when
// the transition ends (the row flips back) and a short message explains why.
export function TaskList({ todos }: { todos: TodayTodo[] }) {
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [items, setDone] = useOptimistic(todos, (state, change: { id: number; done: boolean }) =>
    state.map((t) => (t.id === change.id ? { ...t, done: change.done } : t)),
  );
  const doneCount = items.filter((t) => t.done).length;

  function toggle(todo: TodayTodo) {
    startTransition(async () => {
      setDone({ id: todo.id, done: !todo.done });
      let result: TodoResult;
      try {
        result = await (todo.done ? uncompleteTodo(todo.id) : completeTodo(todo.id));
      } catch {
        // The request never reached the server (offline): don't let it reach
        // the error boundary; the row flips back when the transition ends.
        result = { ok: false, error: OFFLINE };
      }
      setError(result.ok ? null : result.error);
    });
  }

  return (
    <section aria-labelledby="tasks-heading" className="mt-[34px]">
      <div className="mb-cards flex items-center justify-between">
        <h2 id="tasks-heading" className="text-section">
          Tasks
        </h2>
        {items.length > 0 && (
          <span className="overflow-hidden text-meta font-semibold text-muted-foreground tabular-nums">
            {/* key: remount on change so the tick animation replays */}
            <span key={`${doneCount}/${items.length}`} className="inline-block animate-tick motion-reduce:animate-none">
              {doneCount} of {items.length}
            </span>
          </span>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-3 text-meta text-destructive">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <p className="rounded-[18px] border-[1.5px] border-dashed border-[#D7D9D0] p-7 text-center text-meta text-muted-foreground">
          Nothing on the list. Tap + to add a task.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((todo) => (
            <li key={todo.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={todo.done}
                onClick={() => toggle(todo)}
                className="flex h-16 w-full items-center gap-3.5 rounded-[18px] border border-hair bg-card px-[18px] text-left transition-colors active:bg-field"
              >
                <span
                  aria-hidden
                  className={cn(
                    "grid size-7 flex-none place-items-center rounded-full border-2 text-green transition-colors duration-200",
                    todo.done ? "border-lime bg-lime" : "border-[#D5D8CE]",
                  )}
                >
                  {todo.done && <Check className="size-[15px]" strokeWidth={3} />}
                </span>
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate text-[17px] font-semibold tracking-[-0.015em]",
                    todo.done && "text-muted-2 line-through",
                  )}
                >
                  {todo.title}
                </span>
                {todo.priority === "high" && !todo.done && (
                  <span aria-label="High priority" className="-ml-1.5 size-1.5 flex-none rounded-full bg-green" />
                )}
                {todo.category && (
                  <span className="flex-none rounded-full bg-chip px-2.5 py-1.5 text-[11px] font-bold tracking-[0.07em] text-muted-foreground uppercase">
                    {todo.category}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
