"use client";

import { ChevronRight } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { DAY_LABEL, SPLIT_LABEL, SPLITS, type Programs, type Split } from "@/lib/training";
import { cn } from "@/lib/utils";
import { formatDurationMinutes, type WeekDaySummary } from "@/lib/workout";
import { CloseButton } from "./close-button";
import { startSession } from "./session-actions";

type Props = {
  scheduledSplit: Split | null;
  doneToday: boolean;
  lastDurationMinutes: number | null;
  todayDurationMinutes: number | null;
  programs: Programs;
  week: { days: WeekDaySummary[]; done: number; scheduled: number };
};

// Idle Train screen (DESIGN.md "02 · Train"):
// - Scheduled, Rest, or Done state for today
// - Start Session / Train again / Train anyway + "Train something else" picker
// - This week row (Mon–Sun)
export function TrainIdle({
  scheduledSplit,
  doneToday,
  lastDurationMinutes,
  todayDurationMinutes,
  programs,
  week,
}: Props) {
  const [startError, setStartError] = useState<string | null>(null);
  const [pickSplitOpen, setPickSplitOpen] = useState(false);
  const [starting, startSessionTransition] = useTransition();

  function handleStart(split: Split) {
    setStartError(null);
    setPickSplitOpen(false);
    startSessionTransition(async () => {
      try {
        const result = await startSession(split);
        if (!result.ok) setStartError(result.error);
      } catch {
        setStartError("No connection. Couldn't start the session.");
      }
    });
  }

  const activeCount = scheduledSplit ? programs[scheduledSplit].length : 0;

  return (
    <>
      <p className="mt-8 text-eyebrow text-muted-foreground uppercase">Today</p>
      <p className="mt-2 -ml-1.25 mb-4 text-display font-extrabold">
        {scheduledSplit ? SPLIT_LABEL[scheduledSplit] : "Rest"}
      </p>

      {scheduledSplit === null ? (
        <>
          <p className="text-[17px] leading-[1.45] font-medium text-muted-foreground">
            Rest day. It counts toward your streak. Finish a task to keep the day active.
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={starting}
            onClick={() => setPickSplitOpen(true)}
            className="mt-9 h-primary w-full rounded-full border-hair bg-card text-row font-bold text-green"
          >
            {starting ? "Starting…" : "Train anyway"}
          </Button>
        </>
      ) : doneToday ? (
        <>
          <p className="text-[17px] leading-[1.45] font-medium text-muted-foreground">
            Done for today.
            {todayDurationMinutes ? ` ${formatDurationMinutes(todayDurationMinutes)} logged.` : ""} Rest well.
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={starting || activeCount === 0}
            onClick={() => handleStart(scheduledSplit)}
            className="mt-9 h-primary w-full rounded-full border-hair bg-card text-row font-bold text-green"
          >
            {starting ? "Starting…" : "Train again"}
          </Button>
        </>
      ) : (
        <>
          <p className="text-[17px] leading-[1.45] font-medium text-muted-foreground">
            {activeCount} {activeCount === 1 ? "exercise" : "exercises"} queued.
            {lastDurationMinutes ? ` Last session ran ${formatDurationMinutes(lastDurationMinutes)}.` : ""}
          </p>
          <Button
            type="button"
            disabled={starting || activeCount === 0}
            onClick={() => handleStart(scheduledSplit)}
            className="mt-9 h-primary w-full rounded-full text-row font-bold disabled:bg-[#ECECE7] disabled:text-[#B9BBB4] disabled:opacity-100"
          >
            {starting ? "Starting…" : "Start Session"}
          </Button>
          <button
            type="button"
            disabled={starting}
            onClick={() => setPickSplitOpen(true)}
            className="mx-auto mt-[18px] block text-[16px] font-semibold text-green-soft underline decoration-1 underline-offset-[5px]"
          >
            Train something else instead
          </button>
        </>
      )}

      {startError && (
        <p role="alert" className="mt-3 text-center text-meta text-destructive">
          {startError}
        </p>
      )}

      {/* This week strip */}
      <hr className="mt-10 mb-6 border-0 border-t border-hair" />
      <section aria-label="This week" className="pb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-eyebrow text-muted-foreground uppercase">This week</h2>
          <span className="text-[15px] font-bold tabular-nums">
            {week.done} of {week.scheduled} done
          </span>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
          {week.days.map((day) => {
            const label = day.split ? SPLIT_LABEL[day.split] : "—";
            const missed = day.isPast && day.split !== null && !day.done;
            return (
              <div key={day.date}>
                <div className="mb-2 text-[12px] font-bold text-muted-foreground">{DAY_LABEL[day.dow][0]}</div>
                <div
                  aria-label={`${DAY_LABEL[day.dow]}: ${day.split ? SPLIT_LABEL[day.split] : "Rest"}${day.isToday ? ", today" : ""}${day.done ? ", done" : missed ? ", missed" : ""}`}
                  className={cn(
                    "grid h-10 place-items-center rounded-[12px] border text-[11px] font-bold",
                    day.isToday
                      ? "border-green bg-green text-lime"
                      : day.done
                        ? "border-lime-line bg-lime-tint text-green"
                        : missed
                          ? "border-dashed border-hair bg-card text-muted-2"
                          : "border-hair bg-card text-muted-foreground",
                  )}
                >
                  {label}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Train something else picker */}
      <Drawer open={pickSplitOpen} onOpenChange={setPickSplitOpen}>
        <DrawerContent>
          <div className="overflow-y-auto px-gutter pb-[calc(env(safe-area-inset-bottom)+28px)]">
            <div className="flex items-center justify-between">
              <DrawerTitle className="text-sheet font-extrabold">Train something else</DrawerTitle>
              <CloseButton label="Close" onClick={() => setPickSplitOpen(false)} />
            </div>
            <DrawerDescription className="mt-1.5 mb-2.5 text-[16px] font-medium text-muted-foreground">
              The session is saved under the split you pick.
            </DrawerDescription>
            {SPLITS.map((split) => {
              const count = programs[split].length;
              const isScheduled = split === scheduledSplit;
              return (
                <button
                  key={split}
                  type="button"
                  disabled={starting || count === 0}
                  onClick={() => handleStart(split)}
                  className={cn(
                    "mt-2.5 flex w-full items-center justify-between rounded-card border px-5 py-[18px] text-left disabled:opacity-50",
                    isScheduled ? "border-lime-line bg-lime-tint" : "border-hair bg-card",
                  )}
                >
                  <span>
                    <b className="block text-[20px] font-extrabold tracking-[-0.03em]">{SPLIT_LABEL[split]}</b>
                    <span className="text-[14px] font-medium text-muted-foreground">
                      {count} {count === 1 ? "exercise" : "exercises"}
                      {isScheduled ? " · scheduled today" : ""}
                    </span>
                  </span>
                  <ChevronRight className="size-5 text-green" strokeWidth={2} />
                </button>
              );
            })}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
