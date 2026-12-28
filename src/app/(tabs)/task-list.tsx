"use client";

import { CalendarDays, Check, ChevronDown, Clock, Flag, Repeat } from "lucide-react";
import { useEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from "react";
import {
  CATEGORY_TAG_CLASSES,
  PRIORITY_LABEL,
  PRIORITY_ORDER,
  PRIORITY_SHORT,
  PRIORITY_STYLES,
  categoryToneOf,
  rowDates,
} from "@/lib/task-style";
import { formatMoney, isBill } from "@/lib/bills";
import { applyTodoChange, type TodoChange } from "@/lib/series";
import type { TodayTodo } from "@/lib/todos";
import { cn } from "@/lib/utils";
import { TaskSheet } from "./task-sheet";
import { deleteTask, toggleTask } from "./task-ops";
import type { TodoResult } from "./todo-actions";
import { CategoryIcon } from "./todo-fields";

const OFFLINE = "No connection. The change wasn't saved.";
const SORT_KEY = "op_task_sort";

type TaskSort = "priority" | "created";

const sortListeners = new Set<() => void>();
function subscribeSort(onStoreChange: () => void) {
  sortListeners.add(onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    sortListeners.delete(onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}
function getSortSnapshot(): TaskSort {
  try {
    return window.localStorage.getItem(SORT_KEY) === "created" ? "created" : "priority";
  } catch {
    return "priority";
  }
}
const getServerSortSnapshot = (): TaskSort => "priority";

// Today's tasks (Impeccable v2):
// - Compact Priority / Created dropdown beside the Tasks heading
// - Priority mode: High -> Medium -> Low groups with soft pastel full borders
// - Created mode: newest-first chronological list with neutral hairline borders
// - Split interaction: tap the checkbox zone to check off; tap anywhere else
//   on the card to open TaskSheet (no right chevron clutter)
// - Compact 2-row card: full-width title above inline dates + 11px pastel pills
export function TaskList({ todos, today }: { todos: TodayTodo[]; today: string }) {
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [opened, setSelected] = useState<TodayTodo | null>(null);
  const sort = useSyncExternalStore(subscribeSort, getSortSnapshot, getServerSortSnapshot);
  const [sortOpen, setSortOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement>(null);

  const [items, applyChange] = useOptimistic(todos, (state, change: TodoChange) =>
    applyTodoChange(state, change, today),
  );

  // Dismiss sort menu on outside click or Escape.
  useEffect(() => {
    if (!sortOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSortOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [sortOpen]);

  function pickSort(next: TaskSort) {
    setSortOpen(false);
    try {
      window.localStorage.setItem(SORT_KEY, next);
    } catch {}
    sortListeners.forEach((fn) => fn());
  }

  // A task done yesterday leaves the list at midnight; keep its sheet open.
  const selected = opened && (items.find((t) => t.key === opened.key) ?? opened);

  function run(change: TodoChange, action: () => Promise<TodoResult>) {
    startTransition(async () => {
      applyChange(change);
      let result: TodoResult;
      try {
        result = await action();
      } catch {
        result = { ok: false, error: OFFLINE };
      }
      setError(result.ok ? null : result.error);
    });
  }

  function setDone(todo: TodayTodo) {
    setSelected((open) => (open?.key === todo.key ? { ...open, done: !todo.done } : open));
    run({ type: "done", key: todo.key, done: !todo.done }, () => toggleTask(todo));
  }

  function remove(todo: TodayTodo) {
    setSelected(null);
    run({ type: "remove", todo }, () => deleteTask(todo));
  }

  const byCreatedDesc = (a: TodayTodo, b: TodayTodo) =>
    b.createdDate.localeCompare(a.createdDate) || (b.id ?? 0) - (a.id ?? 0) || a.key.localeCompare(b.key);

  const renderRow = (todo: TodayTodo, withPastelBorder: boolean) => {
    const tone = categoryToneOf(todo.category);
    const priStyle = PRIORITY_STYLES[todo.priority];
    const { age, due } = rowDates(todo, today);
    const bill = isBill(todo.category);
    const DueIcon = todo.series ? Repeat : CalendarDays;

    return (
      <li
        key={todo.key}
        className={cn(
          "flex min-h-[56px] items-stretch overflow-hidden rounded-card border bg-card transition-colors",
          withPastelBorder && !todo.done ? priStyle.border : "border-hair",
        )}
      >
        <button
          type="button"
          role="checkbox"
          aria-checked={todo.done}
          aria-label={`Mark ${todo.title} as ${todo.done ? "not " : ""}${bill ? "paid" : "done"}`}
          disabled={todo.fixed}
          onClick={() => setDone(todo)}
          className="group grid flex-none place-items-center self-stretch pr-3 pl-3.5 select-none [-webkit-touch-callout:none]"
        >
          <span
            aria-hidden
            className={cn(
              "grid size-[26px] place-items-center rounded-full border-2 text-on-lime transition-all duration-150 group-active:scale-90",
              todo.done ? "border-lime bg-lime" : todo.fixed ? "border-transparent text-muted-foreground" : "border-ring-border",
            )}
          >
            {todo.done ? (
              <Check className="size-3.5" strokeWidth={3} />
            ) : (
              todo.fixed && <Repeat className="size-4" strokeWidth={2.2} />
            )}
          </span>
        </button>

        <button
          type="button"
          aria-label={`Edit ${todo.title}`}
          onClick={() => setSelected(todo)}
          className="flex min-w-0 flex-1 items-center py-2.5 pr-3.5 pl-0 text-left transition-colors active:bg-field"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex min-w-0 items-baseline justify-between gap-2">
              <span
                className={cn(
                  "min-w-0 truncate text-[15.5px] leading-[1.2] font-semibold tracking-[-0.015em]",
                  todo.done && "text-muted-2 line-through",
                )}
              >
                {todo.title}
              </span>
              {bill && todo.amount !== null && (
                <span
                  className={cn(
                    "flex-none text-[14.5px] leading-[1.2] font-bold tabular-nums",
                    todo.done && "text-muted-2",
                  )}
                >
                  {formatMoney(todo.amount)}
                </span>
              )}
            </span>

            <span className="flex min-w-0 items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-[5px] overflow-hidden text-[11px] leading-[1.2] font-semibold whitespace-nowrap text-muted-foreground">
                {/* The narrowest phones only have room for the due text. */}
                {age && <span className={cn("flex-none", due && "max-[359px]:hidden")}>{age}</span>}
                {due && (
                  <>
                    {age && (
                      <span aria-hidden className="flex-none opacity-60 max-[359px]:hidden">
                        ·
                      </span>
                    )}
                    <span
                      className={cn(
                        "inline-flex min-w-0 items-center gap-[3px]",
                        todo.done
                          ? "text-muted-2"
                          : due.tone === "overdue"
                            ? "text-destructive"
                            : due.tone === "soon"
                              ? "text-green-soft"
                              : "text-muted-foreground",
                      )}
                    >
                      <DueIcon className="size-[11px] flex-none" strokeWidth={2.1} aria-hidden />
                      <span className="truncate">{due.text}</span>
                    </span>
                  </>
                )}
              </span>

              {(todo.category || !todo.done) && (
                <span className="flex flex-none items-center gap-1">
                  {todo.category && (
                    <span
                      className={cn(
                        "inline-flex flex-none items-center gap-[3px] rounded-full px-1.5 py-[2px] text-[11px] leading-[1.2] font-semibold",
                        todo.done ? "bg-chip text-muted-2" : CATEGORY_TAG_CLASSES[tone],
                      )}
                    >
                      <CategoryIcon category={todo.category} className="size-[11px]" strokeWidth={2.2} />
                      {todo.category}
                    </span>
                  )}
                  {!todo.done && (
                    <span
                      title={`${PRIORITY_LABEL[todo.priority]} priority`}
                      className={cn(
                        "inline-flex flex-none items-center gap-[3px] rounded-full px-1.5 py-[2px] text-[11px] leading-[1.2] font-semibold",
                        priStyle.pill,
                      )}
                    >
                      <Flag className="size-[10.5px]" strokeWidth={2.2} aria-hidden />
                      {PRIORITY_SHORT[todo.priority]}
                    </span>
                  )}
                </span>
              )}
            </span>
          </span>
        </button>
      </li>
    );
  };

  const openItems = items.filter((t) => !t.done);
  const doneItems = items.filter((t) => t.done).sort(byCreatedDesc);

  return (
    <section aria-labelledby="tasks-heading" className="mt-7">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="tasks-heading" className="text-section">
          Tasks
        </h2>

        {items.length > 0 && (
          <div ref={sortMenuRef} className="relative flex-none">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={sortOpen}
              aria-label="Sort tasks"
              onClick={() => setSortOpen((v) => !v)}
              className={cn(
                "relative inline-flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-[12.5px] font-bold text-green transition-all after:absolute after:-inset-1 active:scale-95",
                sortOpen ? "border-green-soft bg-field" : "border-hair",
              )}
            >
              {sort === "priority" ? (
                <Flag className="size-[13px] text-muted-foreground" strokeWidth={2.1} aria-hidden />
              ) : (
                <Clock className="size-[13px] text-muted-foreground" strokeWidth={2.1} aria-hidden />
              )}
              <span>{sort === "priority" ? "Priority" : "Created"}</span>
              <ChevronDown
                className={cn(
                  "size-[13px] text-muted-foreground transition-transform duration-150",
                  sortOpen && "rotate-180",
                )}
                strokeWidth={2.2}
                aria-hidden
              />
            </button>

            {sortOpen && (
              <div
                role="menu"
                className="absolute top-[calc(100%+8px)] right-0 z-30 min-w-[184px] rounded-card border border-hair bg-card p-1 shadow-[0_14px_32px_-12px_rgb(var(--shade)/.22),0_2px_6px_rgb(var(--shade)/.05)]"
              >
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={sort === "priority"}
                  onClick={() => pickSort("priority")}
                  className={cn(
                    "flex min-h-[44px] w-full items-center gap-2.5 rounded-field px-3 py-2 text-left transition-colors active:bg-field",
                    sort === "priority" && "bg-lime-tint",
                  )}
                >
                  <Flag
                    className={cn("size-[15px] flex-none", sort === "priority" ? "text-green" : "text-muted-foreground")}
                    strokeWidth={2}
                    aria-hidden
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <b className="text-[13.5px] leading-tight font-bold text-green">Priority</b>
                    <small className="text-[11.5px] leading-tight font-medium text-muted-foreground">
                      High to low
                    </small>
                  </span>
                  {sort === "priority" && <Check className="size-[15px] flex-none text-green" strokeWidth={2.6} aria-hidden />}
                </button>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={sort === "created"}
                  onClick={() => pickSort("created")}
                  className={cn(
                    "flex min-h-[44px] w-full items-center gap-2.5 rounded-field px-3 py-2 text-left transition-colors active:bg-field",
                    sort === "created" && "bg-lime-tint",
                  )}
                >
                  <Clock
                    className={cn("size-[15px] flex-none", sort === "created" ? "text-green" : "text-muted-foreground")}
                    strokeWidth={2}
                    aria-hidden
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <b className="text-[13.5px] leading-tight font-bold text-green">Created</b>
                    <small className="text-[11.5px] leading-tight font-medium text-muted-foreground">
                      Newest first
                    </small>
                  </span>
                  {sort === "created" && <Check className="size-[15px] flex-none text-green" strokeWidth={2.6} aria-hidden />}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <p className="sr-only">
        Tap a task&apos;s checkbox to check it off. Tap the task card to view, edit or delete it.
      </p>

      {error && (
        <p role="alert" className="mb-3 text-meta text-destructive">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <p className="rounded-card border-[1.5px] border-dashed border-border-strong p-7 text-center text-meta text-muted-foreground">
          Nothing on the list. Tap + to add a task.
        </p>
      ) : sort === "priority" ? (
        <div className="space-y-4">
          {PRIORITY_ORDER.map((p) => {
            const list = openItems.filter((t) => t.priority === p).sort(byCreatedDesc);
            if (list.length === 0) return null;
            const st = PRIORITY_STYLES[p];
            return (
              <div key={p}>
                <div
                  className={cn(
                    "mb-2 flex items-center gap-1.5 text-[11px] font-extrabold tracking-[0.08em] uppercase",
                    st.headerText,
                  )}
                >
                  <i aria-hidden className={cn("size-[7px] flex-none rounded-full", st.dot)} />
                  <span>{PRIORITY_LABEL[p]}</span>
                  <em className="font-bold not-italic opacity-75 tabular-nums">{list.length}</em>
                  <span aria-hidden className={cn("ml-1 h-px flex-1", st.divider)} />
                </div>
                <ul className="flex flex-col gap-2">{list.map((t) => renderRow(t, true))}</ul>
              </div>
            );
          })}

          {doneItems.length > 0 && (
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold tracking-[0.08em] text-muted-foreground uppercase">
                <i aria-hidden className="size-[7px] flex-none rounded-full bg-lime" />
                <span>Done</span>
                <em className="font-bold not-italic opacity-75 tabular-nums">{doneItems.length}</em>
                <span aria-hidden className="ml-1 h-px flex-1 bg-hair" />
              </div>
              <ul className="flex flex-col gap-2">{doneItems.map((t) => renderRow(t, false))}</ul>
            </div>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {[...items].sort(byCreatedDesc).map((t) => renderRow(t, false))}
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
