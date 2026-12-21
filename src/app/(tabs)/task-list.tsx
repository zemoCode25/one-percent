"use client";

import { Check, ChevronRight } from "lucide-react";
import { useOptimistic, useRef, useState, useTransition } from "react";
import type { TodayTodo } from "@/lib/todos";
import { cn } from "@/lib/utils";
import { TaskSheet } from "./task-sheet";
import { completeTodo, deleteTodo, uncompleteTodo, type TodoResult } from "./todo-actions";

const OFFLINE = "No connection. The change wasn't saved.";
const LONG_PRESS_MS = 500;

type Change = { type: "done"; id: number; done: boolean } | { type: "remove"; id: number };

// Today's tasks (DESIGN.md §5 "01 · Today"): a "Tasks" header with an
// "n of m" count that ticks when it changes, and one row per todo with a
// round check, the title and a category tag. Done rows are struck through in
// muted-2; high priority shows a small deep-green dot.
//
// Checking is optimistic: the row flips at once and the server action runs
// in a transition. If the save fails, the optimistic state is dropped when
// the transition ends (the row flips back) and a short message explains why.
//
// Each row's chevron (or pressing and holding the row, or right-click / the
// context-menu key) opens the task sheet, where the task can be viewed,
// edited, marked done or deleted; deleting is optimistic too.
export function TaskList({ todos, today }: { todos: TodayTodo[]; today: string }) {
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // The open sheet follows the (optimistic) row, so "Mark done" in the sheet
  // shows at once.
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [items, applyChange] = useOptimistic(todos, (state, change: Change) =>
    change.type === "remove"
      ? state.filter((t) => t.id !== change.id)
      : state.map((t) => (t.id === change.id ? { ...t, done: change.done } : t)),
  );
  // Long press: a timer started on pointer down; if it fires, the click that
  // follows the release must not also toggle the row.
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);
  const doneCount = items.filter((t) => t.done).length;
  const selected = items.find((t) => t.id === selectedId) ?? null;
  const setSelected = (todo: TodayTodo | null) => setSelectedId(todo?.id ?? null);

  function run(change: Change, action: () => Promise<TodoResult>) {
    startTransition(async () => {
      applyChange(change);
      let result: TodoResult;
      try {
        result = await action();
      } catch {
        // The request never reached the server (offline): don't let it reach
        // the error boundary; the optimistic change is dropped when the
        // transition ends.
        result = { ok: false, error: OFFLINE };
      }
      setError(result.ok ? null : result.error);
    });
  }

  function toggle(todo: TodayTodo) {
    if (longPressed.current) {
      longPressed.current = false;
      return;
    }
    setDone(todo);
  }

  function setDone(todo: TodayTodo) {
    run({ type: "done", id: todo.id, done: !todo.done }, () =>
      todo.done ? uncompleteTodo(todo.id) : completeTodo(todo.id),
    );
  }

  function remove(todo: TodayTodo) {
    setSelected(null);
    run({ type: "remove", id: todo.id }, () => deleteTodo(todo.id));
  }

  function startPress(todo: TodayTodo) {
    longPressed.current = false;
    pressTimer.current = setTimeout(() => {
      longPressed.current = true;
      setSelected(todo);
    }, LONG_PRESS_MS);
  }

  function cancelPress() {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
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

      <p className="sr-only">Tap a task to check it off. Use its details button to view, edit or delete it.</p>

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
            <li
              key={todo.id}
              className="flex h-16 items-center rounded-[18px] border border-hair bg-card transition-colors has-[button:first-child:active]:bg-field"
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={todo.done}
                onClick={() => toggle(todo)}
                onPointerDown={() => startPress(todo)}
                onPointerUp={cancelPress}
                onPointerLeave={cancelPress}
                onPointerCancel={cancelPress}
                onContextMenu={(e) => {
                  e.preventDefault();
                  cancelPress();
                  setSelected(todo);
                }}
                className="flex h-full min-w-0 flex-1 items-center gap-3.5 rounded-l-[18px] pl-[18px] text-left select-none [-webkit-touch-callout:none]"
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
              <button
                type="button"
                aria-label={`Details for ${todo.title}`}
                onClick={() => setSelected(todo)}
                className="grid h-full w-12 flex-none place-items-center rounded-r-[18px] text-muted-2 transition-colors active:bg-field active:text-green"
              >
                <ChevronRight className="size-5" strokeWidth={2.2} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <TaskSheet
        todo={selected}
        today={today}
        onClose={() => setSelected(null)}
        onToggle={setDone}
        onDelete={remove}
      />
    </section>
  );
}
