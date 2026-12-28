"use client";

import { Bell, Clock, Dumbbell, NotebookPen, Repeat, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { SnoozeButton } from "@/components/snooze-button";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { formatTimeRange, relativeDay, toMinutes, type CalendarEvent, type CalendarItem, type Now } from "@/lib/calendar";
import { EVENT_FILL } from "@/lib/event-style";
import { REMINDERS_AVAILABLE, remindersText } from "@/lib/reminders";
import { REPEAT_TEXT } from "@/lib/repeat";
import { cn } from "@/lib/utils";
import { startSession } from "../train/session-actions";
import { deleteEvent } from "./event-actions";
import { EventForm } from "./event-form";

export type WorkoutItem = Extract<CalendarItem, { kind: "split" | "work" }>;

export type SheetState =
  | { type: "new"; date: string; start: number }
  | { type: "edit"; event: CalendarEvent }
  | { type: "event"; event: CalendarEvent; date: string; /** Opened from a notification. */ snooze?: boolean }
  | { type: "workout"; item: WorkoutItem };

const CONFIRM_MS = 3000;
const primaryClass = "h-primary flex-1 rounded-full text-row font-bold";
const footerClass = "flex items-center gap-3 px-gutter pt-5 pb-[calc(env(safe-area-inset-bottom)+20px)]";

// The calendar's one sheet: new event/task, event details, editing an event,
// or a workout. One drawer, so Edit swaps the content instead of stacking.
export function CalendarSheet({
  sheet,
  now,
  sessionRunning,
  onChange,
  onSaved,
}: {
  sheet: SheetState | null;
  now: Now;
  sessionRunning: boolean;
  onChange: (sheet: SheetState | null) => void;
  /** Called with the day a new or moved item is on. */
  onSaved: (date: string) => void;
}) {
  const close = () => onChange(null);
  return (
    <Drawer open={sheet !== null} onOpenChange={(open) => !open && close()}>
      <DrawerContent>
        {(sheet?.type === "new" || sheet?.type === "edit") && (
          <EventForm
            key={sheet.type}
            initial={sheet.type === "edit" ? sheet.event : { date: sheet.date, start: sheet.start }}
            today={now.today}
            onSaved={(date) => {
              close();
              // A repeating event starts on its first day, often long before
              // the one being looked at, so stay put.
              if (date !== null) onSaved(date);
            }}
          />
        )}
        {sheet?.type === "event" && (
          <EventDetails
            event={sheet.event}
            date={sheet.date}
            today={now.today}
            snooze={sheet.snooze ?? false}
            onEdit={() => onChange({ type: "edit", event: sheet.event })}
            onDeleted={close}
          />
        )}
        {sheet?.type === "workout" && (
          <WorkoutDetails item={sheet.item} today={now.today} sessionRunning={sessionRunning} />
        )}
      </DrawerContent>
    </Drawer>
  );
}

function SheetHead({
  kind,
  title,
  description,
  swatch,
}: {
  kind: string;
  title: string;
  description: string;
  swatch?: string;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-eyebrow text-muted-foreground uppercase">
          {swatch && <span aria-hidden className={cn("size-3.5 rounded-[4px] border border-green/10", swatch)} />}
          {kind}
        </p>
        <DrawerClose
          aria-label="Close"
          className="grid size-10 flex-none place-items-center rounded-full bg-chip text-green"
        >
          <X className="size-[18px]" strokeWidth={2.4} />
        </DrawerClose>
      </div>
      <DrawerTitle className="mt-2.5 text-sheet break-words">{title}</DrawerTitle>
      <DrawerDescription className="sr-only">{description}</DrawerDescription>
    </>
  );
}

function Row({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 border-b border-hair py-3.5 text-[15px] leading-[1.4] font-semibold text-ink-soft [&_svg]:mt-px [&_svg]:size-[18px] [&_svg]:flex-none [&_svg]:text-muted-foreground">
      {icon}
      <span className="min-w-0 break-words whitespace-pre-wrap">{children}</span>
    </li>
  );
}

function EventDetails({
  event,
  date,
  today,
  snooze,
  onEdit,
  onDeleted,
}: {
  event: CalendarEvent;
  date: string;
  today: string;
  snooze: boolean;
  onEdit: () => void;
  onDeleted: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();
  const repeats = event.repeat === "none" ? null : REPEAT_TEXT[event.repeat];

  // The delete button arms for a few seconds, then disarms.
  useEffect(() => {
    if (!confirm) return;
    const t = setTimeout(() => setConfirm(false), CONFIRM_MS);
    return () => clearTimeout(t);
  }, [confirm]);

  function remove() {
    if (!confirm) {
      setConfirm(true);
      return;
    }
    startDelete(async () => {
      try {
        const result = await deleteEvent(event.id);
        if (result.ok) onDeleted();
        else setError(result.error);
      } catch {
        setError("No connection. The event wasn't deleted.");
      }
    });
  }

  const armed = confirm || deleting;
  return (
    <>
      <div className="min-h-0 overflow-y-auto px-gutter">
        <SheetHead
          kind={repeats ? `Event · repeats ${repeats}` : "Event"}
          title={event.title}
          description="Event details, with edit and delete."
          swatch={EVENT_FILL[event.color]}
        />
        <ul className="mt-4 border-t border-hair">
          <Row icon={<Clock />}>
            {relativeDay(date, today)} ·{" "}
            {event.startTime && event.endTime
              ? formatTimeRange(toMinutes(event.startTime), toMinutes(event.endTime))
              : "All day"}
          </Row>
          {REMINDERS_AVAILABLE && (
            <Row icon={<Bell />}>{remindersText(event.reminders, event.startTime !== null) ?? "No reminders"}</Row>
          )}
          {repeats && <Row icon={<Repeat />}>Repeats {repeats}. Edits apply to every occurrence.</Row>}
          {event.notes && <Row icon={<NotebookPen />}>{event.notes}</Row>}
        </ul>
        {snooze && <SnoozeButton target={{ kind: "event", id: event.id, date }} className="mt-3" />}
        {error && (
          <p role="alert" className="mt-3 text-meta text-destructive">
            {error}
          </p>
        )}
      </div>
      <div className={footerClass}>
        <button
          type="button"
          onClick={remove}
          disabled={deleting}
          aria-label={
            armed ? `Tap again to delete ${repeats ? "every occurrence" : "this event"}` : "Delete event"
          }
          className={cn(
            "flex h-primary flex-none items-center justify-center gap-2 rounded-full font-bold transition-colors",
            armed ? "bg-danger-solid px-5 text-[16px] text-white" : "w-primary bg-destructive/10 text-destructive",
            armed && repeats && "flex-1",
          )}
        >
          <Trash2 className="size-5" strokeWidth={2.2} />
          {deleting ? "Deleting…" : confirm && (repeats ? "Delete every occurrence?" : "Delete?")}
        </button>
        {!(armed && repeats) && (
          <Button type="button" onClick={onEdit} disabled={deleting} className={primaryClass}>
            Edit
          </Button>
        )}
      </div>
    </>
  );
}

function WorkoutDetails({ item, today, sessionRunning }: { item: WorkoutItem; today: string; sessionRunning: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [starting, startTransition] = useTransition();
  const running = item.kind === "work" && item.session.active;
  const canStart = item.kind === "split" && item.split !== null && !item.done && item.date === today && !sessionRunning;

  const status =
    item.kind === "work"
      ? running
        ? "Running now"
        : `Workout done · ${item.end - item.start} min`
      : item.split === null
        ? "Rest day: your streak is protected"
        : item.done
          ? "Workout done"
          : "Scheduled workout";

  function start() {
    if (item.kind !== "split" || item.split === null) return;
    const { split } = item;
    startTransition(async () => {
      try {
        const result = await startSession(split);
        if (result.ok) router.push("/train");
        else setError(result.error);
      } catch {
        setError("No connection. Couldn't start the session.");
      }
    });
  }

  return (
    <>
      <div className="min-h-0 overflow-y-auto px-gutter">
        <SheetHead kind="Workout" title={item.title} description="Workout details." />
        <ul className="mt-4 border-t border-hair">
          <Row icon={<Clock />}>
            {relativeDay(item.date, today)}
            {item.kind === "work" && !running && ` · ${formatTimeRange(item.start, item.end)}`}
          </Row>
          <Row icon={<Dumbbell />}>{status}</Row>
        </ul>
        {error && (
          <p role="alert" className="mt-3 text-meta text-destructive">
            {error}
          </p>
        )}
      </div>
      <div className={footerClass}>
        {canStart ? (
          <Button type="button" onClick={start} disabled={starting} className={primaryClass}>
            {starting ? "Starting…" : "Start Session"}
          </Button>
        ) : (
          <Button
            asChild
            className={cn(primaryClass, !running && "border-hair bg-card text-green hover:bg-field")}
          >
            <Link href="/train">{running ? "Resume session" : "Open Train"}</Link>
          </Button>
        )}
      </div>
    </>
  );
}
