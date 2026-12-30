"use client";

import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Minus,
  Moon,
  Play,
  Plus,
  Repeat,
} from "lucide-react";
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
import { ShareLatest } from "./share-latest";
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
  /** For a shared picture, if they turn it on. */
  name: string | null;
  week: { days: WeekDaySummary[]; done: number; scheduled: number };
};

// Idle Train screen (DESIGN.md "02 · Train"):
// - Scheduled, Rest, or Done state for today
// - Start Session / Train again + Share / Train anyway + "Train something else" picker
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
  name,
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
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3">
        <p className="-ml-0.5 text-[clamp(52px,18vw,76px)] leading-[0.96] font-extrabold tracking-[-0.035em]">
          {scheduledSplit ? SPLIT_LABEL[scheduledSplit] : "Rest"}
        </p>
        {scheduledSplit !== null && (
          <button
            type="button"
            disabled={starting}
            onClick={() => setPickSplitOpen(true)}
            className="relative inline-flex h-9 flex-none items-center gap-1.5 rounded-full border border-hair bg-card px-3 text-[13px] font-bold text-green-soft transition-transform after:absolute after:-inset-1 active:scale-95 disabled:opacity-50"
          >
            <Repeat className="size-3.5" strokeWidth={2.1} aria-hidden />
            Switch
          </button>
        )}
      </div>

      {scheduledSplit === null ? (
        <>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-hair bg-card px-3 text-[13px] font-bold text-green">
              <Moon className="size-3.5 text-muted-foreground" strokeWidth={2} aria-hidden />
              Rest day
            </span>
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-lime-line bg-lime-tint px-3 text-[13px] font-bold text-green">
              <Flame className="size-3.5 text-green" strokeWidth={2} aria-hidden />
              Streak safe
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={starting}
            onClick={() => setPickSplitOpen(true)}
            className="mt-5 h-primary w-full rounded-full border-hair bg-card text-row font-bold text-green"
          >
            <Dumbbell className="size-[18px]" strokeWidth={2} aria-hidden />
            {starting ? "Starting…" : "Train anyway"}
          </Button>
        </>
      ) : doneToday ? (
        <>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-lime-line bg-lime-tint px-3 text-[13px] font-bold text-green">
              <Check className="size-3.5 text-green" strokeWidth={2.6} aria-hidden />
              Done
            </span>
            {todayDurationMinutes && (
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-hair bg-card px-3 text-[13px] font-bold text-green tabular-nums">
                <Clock className="size-3.5 text-muted-foreground" strokeWidth={2} aria-hidden />
                {formatDurationMinutes(todayDurationMinutes)}
              </span>
            )}
          </div>
          <div className="mt-5 flex gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={starting || activeCount === 0}
              onClick={() => handleStart(scheduledSplit)}
              className="h-primary min-w-0 flex-1 gap-2 rounded-full border-hair bg-card px-3 text-row font-bold text-green"
            >
              <Repeat className="size-[18px]" strokeWidth={2} aria-hidden />
              {starting ? "Starting…" : "Train again"}
            </Button>
            <ShareLatest unit={unit} name={name} />
          </div>
        </>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-hair bg-card px-3 text-[13px] font-bold text-green tabular-nums">
              <Dumbbell className="size-3.5 text-muted-foreground" strokeWidth={2} aria-hidden />
              {activeCount} {activeCount === 1 ? "exercise" : "exercises"}
            </span>
            {lastDurationMinutes && (
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-hair bg-card px-3 text-[13px] font-bold text-green tabular-nums">
                <Clock className="size-3.5 text-muted-foreground" strokeWidth={2} aria-hidden />
                Last {lastDurationMinutes}m
              </span>
            )}
            {skippedCount > 0 && (
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-hair bg-card px-3 text-[13px] font-bold text-muted-foreground tabular-nums">
                {skippedCount} skipped
              </span>
            )}
          </div>
          <Button
            type="button"
            disabled={starting || activeCount === 0}
            onClick={() => handleStart(scheduledSplit)}
            className="mt-5 h-primary w-full rounded-full text-row font-bold disabled:bg-disabled disabled:text-muted-2 disabled:opacity-100"
          >
            <Play className="size-[17px] fill-current" aria-hidden />
            {starting ? "Starting…" : "Start Session"}
          </Button>
        </>
      )}

      {startError && (
        <p role="alert" className="mt-3 text-center text-meta text-destructive">
          {startError}
        </p>
      )}

      {/* Today's plan: pulled cleanly above the fold on scheduled & done days */}
      {scheduledSplit !== null && (
        <section aria-label="Today's plan">
          <div className="mt-7 mb-3 flex items-center justify-between">
            <h2 className="text-eyebrow text-muted-foreground uppercase">Today&apos;s plan</h2>
            <button
              type="button"
              onClick={() => setEditPlan((v) => !v)}
              aria-pressed={editPlan}
              className="-my-2.5 min-h-[44px] px-2 text-[15px] font-bold text-green-soft"
            >
              {editPlan ? "Done" : "Edit"}
            </button>
          </div>

          <div className="rounded-card border border-hair bg-card px-4">
            {plan.length === 0 && (
              <p className="py-3.5 text-[14px] font-medium text-muted-foreground">No exercises. Add one below.</p>
            )}
            {plan.map((item, index) => {
              const ex = byId.get(item.exerciseId);
              if (!ex) return null;
              const heading = headings[index];
              const showHeading = heading !== null && heading !== headings[index - 1];
              const body = (
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block text-[16px] font-bold tracking-[-0.015em]",
                      item.skipped && "text-muted-2 line-through",
                    )}
                  >
                    {ex.name}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[14px] font-medium text-muted-foreground tabular-nums">
                    {item.skipped ? (
                      "Skipped"
                    ) : (
                      <>
                        <span>{formatTarget(ex, unit)}</span>
                        {item.added && (
                          <span className="rounded-full bg-lime-tint px-2 py-0.5 text-[11px] font-bold text-green">
                            Today
                          </span>
                        )}
                      </>
                    )}
                  </span>
                </span>
              );
              const rowClass = cn(
                "flex w-full items-center justify-between gap-3 py-3 text-left",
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
            className="mt-3 flex h-[52px] w-full items-center justify-center gap-2 rounded-card border-[1.5px] border-dashed border-border-strong text-[15px] font-bold text-ink-soft transition-transform active:scale-[0.98]"
          >
            <Plus className="size-[18px]" strokeWidth={2.2} />
            Add exercise
          </button>
        </section>
      )}

      {/* This week strip */}
      <hr className="mt-7 mb-5 border-0 border-t border-hair" />
      <section aria-label="This week" className="pb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-eyebrow text-muted-foreground uppercase">This week</h2>
          <span className="inline-flex h-7 items-center rounded-full bg-chip px-3 text-[13px] font-bold text-green tabular-nums">
            {week.done}/{week.scheduled}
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
                      ? "border-deep bg-deep text-lime"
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
          split={scheduledSplit}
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
      className="relative grid size-9 place-items-center rounded-full border border-hair bg-card text-green after:absolute after:-inset-1 disabled:opacity-35 [&_svg]:size-3.5 [&_svg]:stroke-[2.4]"
    >
      {children}
    </button>
  );
}
