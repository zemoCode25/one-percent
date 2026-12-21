"use client";

import { ArrowDown, ArrowUp, ChevronRight, Minus, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import {
  DAY_LABEL,
  SPLIT_LABEL,
  SPLITS,
  formatTarget,
  type ExerciseInfo,
  type Programs,
  type Split,
  type WeightUnit,
} from "@/lib/training";
import { cn } from "@/lib/utils";
import {
  activePlanIds,
  formatDurationMinutes,
  planSectionHeading,
  type PlanItem,
  type WeekDaySummary,
} from "@/lib/workout";
import { AddExerciseSheet } from "./add-exercise-sheet";
import { CloseButton } from "./close-button";
import { startSession, updateTodayPlan } from "./session-actions";
import { TargetView } from "./target-view";

type Props = {
  scheduledSplit: Split | null;
  doneToday: boolean;
  lastDurationMinutes: number | null;
  todayDurationMinutes: number | null;
  planItems: PlanItem[] | null;
  programs: Programs;
  exercises: ExerciseInfo[];
  unit: WeightUnit;
  week: { days: WeekDaySummary[]; done: number; scheduled: number };
};

// Idle Train screen (DESIGN.md "02 · Train"):
// - Scheduled, Rest, or Done state for today
// - Start Session / Train again / Train anyway + "Train something else" picker
// - Today's plan: tap to edit target (permanent), Edit mode to reorder/skip
//   (today only), Add exercise (today only)
// - This week row (Mon–Sun)
export function TrainIdle({
  scheduledSplit,
  doneToday,
  lastDurationMinutes,
  todayDurationMinutes,
  planItems: savedPlan,
  programs,
  exercises,
  unit,
  week,
}: Props) {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const [plan, setPlan] = useState<PlanItem[]>(savedPlan ?? []);
  const [editPlan, setEditPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [pickSplitOpen, setPickSplitOpen] = useState(false);
  const [targetId, setTargetId] = useState<number | null>(null);

  const [savingPlan, startPlanTransition] = useTransition();
  const [starting, startSessionTransition] = useTransition();

  // Keep local plan in sync with server revalidations when not mid-save.
  const savedPlanKey = (savedPlan ?? []).map((p) => `${p.exerciseId}:${p.skipped ? 1 : 0}:${p.added ? 1 : 0}`).join(",");
  const [seenPlanKey, setSeenPlanKey] = useState(savedPlanKey);
  if (savedPlanKey !== seenPlanKey && !savingPlan) {
    setSeenPlanKey(savedPlanKey);
    setPlan(savedPlan ?? []);
  }

  function mutatePlan(next: PlanItem[], onDone?: () => void) {
    if (!scheduledSplit) return;
    const before = plan;
    setPlan(next);
    setPlanError(null);
    startPlanTransition(async () => {
      try {
        const result = await updateTodayPlan(scheduledSplit, next);
        if (!result.ok) {
          setPlan(before);
          setPlanError(result.error);
        } else {
          onDone?.();
        }
      } catch {
        setPlan(before);
        setPlanError("No connection. Today's plan wasn't saved.");
      }
    });
  }

  function movePlanItem(index: number, by: -1 | 1) {
    const next = [...plan];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    mutatePlan(next);
  }

  function toggleSkip(exerciseId: number) {
    mutatePlan(plan.map((item) => (item.exerciseId === exerciseId ? { ...item, skipped: !item.skipped } : item)));
  }

  function addTodayExercise(exerciseId: number) {
    if (plan.some((p) => p.exerciseId === exerciseId)) {
      setAddOpen(false);
      return;
    }
    mutatePlan([...plan, { exerciseId, skipped: false, added: true }], () => setAddOpen(false));
  }

  function handleStart(split: Split) {
    setStartError(null);
    setPickSplitOpen(false);
    setEditPlan(false);
    startSessionTransition(async () => {
      try {
        const result = await startSession(split);
        if (!result.ok) setStartError(result.error);
      } catch {
        setStartError("No connection. Couldn't start the session.");
      }
    });
  }

  const activeCount = activePlanIds(plan).length;
  const skippedCount = plan.length - activeCount;
  const targetExercise = targetId !== null ? (byId.get(targetId) ?? null) : null;

  const headings = scheduledSplit
    ? plan.map((item) => {
        const ex = byId.get(item.exerciseId);
        return ex ? planSectionHeading(ex, scheduledSplit, item.added) : null;
      })
    : [];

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
            {activeCount} {activeCount === 1 ? "exercise" : "exercises"} queued
            {skippedCount > 0 ? ` · ${skippedCount} skipped` : ""}.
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

      {/* Today's plan: shown on scheduled and done days (not rest days) */}
      {scheduledSplit !== null && (
        <section aria-label="Today's plan">
          <div className="mt-10 mb-3 flex items-center justify-between">
            <h2 className="text-eyebrow text-muted-foreground uppercase">Today&apos;s plan</h2>
            <button
              type="button"
              onClick={() => setEditPlan((v) => !v)}
              aria-pressed={editPlan}
              className="px-0.5 py-1.5 text-[15px] font-bold text-green-soft"
            >
              {editPlan ? "Done" : "Edit"}
            </button>
          </div>

          <div className="rounded-card border border-hair bg-card px-[18px]">
            {plan.length === 0 && (
              <p className="py-[14px] text-[14px] font-medium text-muted-foreground">No exercises. Add one below.</p>
            )}
            {plan.map((item, index) => {
              const ex = byId.get(item.exerciseId);
              if (!ex) return null;
              const heading = headings[index];
              const showHeading = heading !== null && heading !== headings[index - 1];
              const sub = item.skipped
                ? "Skipped today"
                : `Target ${formatTarget(ex, unit)}${item.added ? " · today only" : ""}`;
              const body = (
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block text-[17px] font-bold tracking-[-0.02em]",
                      item.skipped && "text-muted-2 line-through",
                    )}
                  >
                    {ex.name}
                  </span>
                  <span className="mt-0.5 block text-[14px] font-medium text-muted-foreground">{sub}</span>
                </span>
              );
              const rowClass = cn(
                "flex w-full items-center justify-between gap-3 py-[14px] text-left",
                index > 0 && !showHeading && "border-t border-hair",
              );

              return (
                <div key={item.exerciseId}>
                  {showHeading && (
                    <p className="pt-4 pb-0.5 text-eyebrow text-muted-foreground uppercase">{heading}</p>
                  )}
                  {editPlan ? (
                    <div className={rowClass}>
                      {body}
                      <span className="flex flex-none gap-1.5">
                        <PlanControlButton
                          label={`Move ${ex.name} up`}
                          disabled={index === 0}
                          onClick={() => movePlanItem(index, -1)}
                        >
                          <ArrowUp />
                        </PlanControlButton>
                        <PlanControlButton
                          label={`Move ${ex.name} down`}
                          disabled={index === plan.length - 1}
                          onClick={() => movePlanItem(index, 1)}
                        >
                          <ArrowDown />
                        </PlanControlButton>
                        <PlanControlButton
                          label={item.skipped ? `Restore ${ex.name}` : `Skip ${ex.name} today`}
                          onClick={() => toggleSkip(item.exerciseId)}
                        >
                          {item.skipped ? <Plus /> : <Minus />}
                        </PlanControlButton>
                      </span>
                    </div>
                  ) : (
                    <button type="button" className={rowClass} onClick={() => setTargetId(item.exerciseId)}>
                      {body}
                      <ChevronRight className="size-[18px] flex-none text-muted-2" strokeWidth={2.2} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {planError && (
            <p role="alert" className="mt-3 text-meta text-destructive">
              {planError}
            </p>
          )}

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="mt-3.5 flex h-[60px] w-full items-center justify-center gap-2 rounded-card border-[1.5px] border-dashed border-[#CDD1C4] text-[16px] font-bold text-[#55594F]"
          >
            <Plus className="size-[18px]" strokeWidth={2.2} />
            Add exercise
          </button>
        </section>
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

      {/* Add exercise for today only */}
      {scheduledSplit !== null && (
        <AddExerciseSheet
          open={addOpen}
          onOpenChange={setAddOpen}
          existingIds={new Set(plan.map((p) => p.exerciseId))}
          exercises={exercises}
          unit={unit}
          description="Added for today only."
          emptyMessage="Every exercise is already in today's plan."
          pending={savingPlan}
          error={planError}
          onSelect={addTodayExercise}
        />
      )}

      {/* Target editor (permanent, shared with Settings → Program) */}
      <Drawer open={targetExercise !== null} onOpenChange={(open) => !open && setTargetId(null)}>
        <DrawerContent>
          <div className="overflow-y-auto px-gutter pb-[calc(env(safe-area-inset-bottom)+28px)]">
            {targetExercise && (
              <TargetView
                key={[
                  targetExercise.id,
                  targetExercise.targetSets,
                  targetExercise.targetReps,
                  targetExercise.targetWeightKg,
                  targetExercise.weightStepKg,
                ].join()}
                exercise={targetExercise}
                unit={unit}
                onBack={() => setTargetId(null)}
              />
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}

function PlanControlButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-[34px] place-items-center rounded-full border border-hair bg-card text-green disabled:opacity-35 [&_svg]:size-3.5 [&_svg]:stroke-[2.4]"
    >
      {children}
    </button>
  );
}
