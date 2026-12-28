import { Bell, Receipt, Repeat } from "lucide-react";
import {
  LIST_DAYS,
  dateRange,
  dayNumber,
  formatMinutes,
  formatTimeRange,
  fullDate,
  itemPhase,
  itemsForDay,
  monthGrid,
  relativeDay,
  type CalendarData,
  type CalendarItem,
  type Now,
} from "@/lib/calendar";
import { formatMoney, isBill, isLate } from "@/lib/bills";
import { formatDay } from "@/lib/due";
import { EVENT_BAR, EVENT_FILL } from "@/lib/event-style";
import { REMINDERS_AVAILABLE, shortReminder } from "@/lib/reminders";
import { REPEAT_LABEL } from "@/lib/repeat";
import { taskTimeText } from "@/lib/task-time";
import type { TodayTodo } from "@/lib/todos";
import { cn } from "@/lib/utils";
import { TaskCheck } from "./task-check";

type ViewProps = {
  data: CalendarData;
  date: string;
  now: Now;
  onOpen: (item: CalendarItem) => void;
  onToggleTask: (todo: TodayTodo) => void;
};

// List: two weeks of plans, grouped by day.
export function ListView({ date, ...props }: ViewProps) {
  const days = dateRange(date, LIST_DAYS).filter((day) => agendaItems(props.data, day, props.now).length > 0);
  if (days.length === 0) {
    return (
      <p className="mx-gutter mt-5 rounded-card border-[1.5px] border-dashed border-border-strong p-7 text-center text-meta text-muted-foreground">
        Nothing in these two weeks. Tap + to add something.
      </p>
    );
  }
  return days.map((day) => <DayAgenda key={day} date={day} {...props} />);
}

// Month: the grid, with the selected day's agenda below.
export function MonthView({ onPickDay, ...props }: ViewProps & { onPickDay: (date: string) => void }) {
  const { data, date, now } = props;
  return (
    <>
      <div aria-hidden className="grid grid-cols-7 px-3 pt-3 pb-1.5 text-center text-[11px] font-bold text-muted-foreground">
        {[..."MTWTFSS"].map((label, i) => (
          <span key={i}>{label}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 px-3">
        {monthGrid(date).map((day) => {
          const { allDay, timed } = itemsForDay(data, day, now);
          // Workouts are the dot by the date, not a bar.
          const bars = [...allDay, ...timed].filter((item) => item.kind === "event" || item.kind === "task");
          const trained = timed.some((item) => item.kind === "work" && !item.session.active);
          const planned = !trained && allDay.some((item) => item.kind === "split" && item.split !== null);
          const selected = day === date;
          const today = day === now.today;
          return (
            <button
              key={day}
              type="button"
              aria-pressed={selected}
              aria-current={today ? "date" : undefined}
              aria-label={[
                fullDate(day),
                bars.length > 0 && `${bars.length} ${bars.length === 1 ? "item" : "items"}`,
                trained && "workout done",
                planned && "workout scheduled",
              ]
                .filter(Boolean)
                .join(", ")}
              onClick={() => onPickDay(day)}
              className="flex min-h-[74px] min-w-0 flex-col gap-0.5 border-t border-hair px-0.5 py-1 text-left"
            >
              <span className="flex items-center justify-between pr-[3px]">
                <b
                  className={cn(
                    "grid size-6 place-items-center rounded-full text-[13px] font-bold tabular-nums",
                    day.slice(0, 7) !== date.slice(0, 7) && "text-muted-2",
                    today && "bg-lime text-on-lime",
                    selected && "bg-deep text-white",
                    selected && today && "text-lime",
                  )}
                >
                  {dayNumber(day)}
                </b>
                {(trained || planned) && (
                  <i
                    className={cn("size-1.5 rounded-full", trained ? "bg-lime" : "inset-ring-[1.5px] inset-ring-green")}
                  />
                )}
              </span>
              {bars.slice(0, 2).map((item) => (
                <span
                  key={item.key}
                  className={cn(
                    "block truncate rounded-[5px] px-1 py-0.5 text-[11px] leading-[1.25] font-bold",
                    item.kind === "event" ? EVENT_FILL[item.event.color] : "bg-card inset-ring inset-ring-hair",
                    item.kind === "task" && item.todo.done && "text-muted-2 line-through",
                    item.kind === "task" && isLate(item.todo, now.today) && "text-destructive",
                  )}
                >
                  {item.kind === "task" && isBill(item.todo.category) && (
                    <Receipt className="mr-0.5 inline size-[10px] align-[-1px]" strokeWidth={2.4} aria-hidden />
                  )}
                  {item.title}
                </span>
              ))}
              {bars.length > 2 && (
                <span className="pl-1 text-[11px] font-bold text-muted-foreground">+{bars.length - 2}</span>
              )}
            </button>
          );
        })}
      </div>
      <DayAgenda {...props} />
    </>
  );
}

/** A day's rows: all-day first, then by time. A rest day isn't a row. */
function agendaItems(data: CalendarData, date: string, now: Now): CalendarItem[] {
  const { allDay, timed } = itemsForDay(data, date, now);
  return [...allDay.filter((item) => !(item.kind === "split" && item.split === null)), ...timed];
}

function DayAgenda({ data, date, now, onOpen, onToggleTask }: ViewProps) {
  const items = agendaItems(data, date, now);
  const heading = formatDay(date);
  const near = relativeDay(date, now.today);
  return (
    <section aria-label={fullDate(date)} className="px-gutter">
      <div className="flex items-center justify-between pt-[22px] pb-1.5">
        <h2 className="text-[17px] font-extrabold tracking-[-0.02em]">
          {heading}
        </h2>
        {near !== heading && (
          <span
            className={cn(
              "text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase",
              date === now.today && "rounded-full bg-lime px-[9px] py-1 text-on-lime",
            )}
          >
            {near}
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <p className="py-3 text-meta text-muted-foreground">Nothing planned.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <AgendaRow key={item.key} item={item} now={now} onOpen={onOpen} onToggleTask={onToggleTask} />
          ))}
        </ul>
      )}
    </section>
  );
}

/** "· 🔔 10 min": the soonest reminder. */
function Reminder({ reminders, timed }: { reminders: number[]; timed: boolean }) {
  const text = REMINDERS_AVAILABLE ? shortReminder(reminders, timed) : null;
  if (!text) return null;
  return (
    <>
      <span aria-hidden>·</span>
      <Bell className="size-3 flex-none" strokeWidth={2} aria-label="Reminder" />
      {text}
    </>
  );
}

function AgendaRow({ item, now, onOpen, onToggleTask }: Pick<ViewProps, "now" | "onOpen" | "onToggleTask"> & { item: CalendarItem }) {
  const phase = itemPhase(item, now);
  const done = item.kind === "task" && item.todo.done;
  const late = item.kind === "task" && isLate(item.todo, now.today);
  const range = item.start === null ? "All day" : formatTimeRange(item.start, item.end);

  let bar: string;
  let sub: React.ReactNode;
  if (item.kind === "event") {
    bar = EVENT_BAR[item.event.color];
    sub = (
      <>
        {range}
        <Reminder reminders={item.event.reminders} timed={item.start !== null} />
        {item.event.repeat !== "none" && (
          <>
            <span aria-hidden>·</span>
            <Repeat className="size-3" strokeWidth={2} aria-hidden />
            {REPEAT_LABEL[item.event.repeat]}
          </>
        )}
      </>
    );
  } else if (item.kind === "task") {
    bar = "bg-card inset-ring-[1.5px] inset-ring-ring-border";
    const { todo } = item;
    const bill = isBill(todo.category);
    const what = !bill ? "Task" : todo.done ? "Paid" : late ? "Overdue" : "Bill";
    sub = (
      <>
        {bill && <Receipt className="size-3 flex-none" strokeWidth={2} aria-hidden />}
        <span className="truncate">
          {[what, bill && todo.amount !== null && formatMoney(todo.amount), taskTimeText(todo)].filter(Boolean).join(" · ")}
        </span>
        {todo.series && (
          <>
            <span aria-hidden>·</span>
            <Repeat className="size-3 flex-none" strokeWidth={2} aria-hidden />
            {REPEAT_LABEL[todo.series.repeat]}
          </>
        )}
        {!todo.done && <Reminder reminders={todo.reminders} timed={item.start !== null} />}
      </>
    );
  } else if (item.kind === "split") {
    bar = item.done ? "bg-lime" : "bg-card inset-ring-[1.5px] inset-ring-green";
    sub = item.done ? "Workout done" : "Scheduled workout";
  } else {
    bar = "bg-green";
    sub = item.session.active ? "In progress" : `${item.end - item.start} min`;
  }

  return (
    <li className="flex items-stretch border-b border-hair">
      <button type="button" onClick={() => onOpen(item)} className="flex min-w-0 flex-1 items-center gap-3 py-[11px] text-left">
        <span
          className={cn(
            "w-[46px] flex-none text-[13px] font-bold tabular-nums",
            phase === "past" && "text-muted-foreground",
          )}
        >
          {item.start !== null ? formatMinutes(item.start) : item.kind === "split" ? "" : "All day"}
        </span>
        <span aria-hidden className={cn("min-h-[34px] w-1 flex-none self-stretch rounded-full", bar)} />
        <span className="min-w-0 flex-1">
          <b
            className={cn(
              "block truncate text-[16px] leading-[1.3] font-bold tracking-[-0.015em]",
              phase === "past" && "text-muted-foreground",
              done && "text-muted-2 line-through",
            )}
          >
            {item.title}
          </b>
          <span
            className={cn(
              "mt-0.5 flex min-w-0 items-center gap-1 text-[13px] font-medium whitespace-nowrap",
              late ? "text-destructive" : "text-muted-foreground",
            )}
          >{sub}</span>
        </span>
      </button>
      {item.kind === "task" && <TaskCheck todo={item.todo} onToggle={onToggleTask} size="md" className="-mr-2 w-11" />}
    </li>
  );
}
