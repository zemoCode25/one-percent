"use client";

import { ChevronRight, Settings } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import {
  DAY_LABEL,
  SPLIT_LABEL,
  SPLITS,
  WEEK_ORDER,
  type ExerciseInfo,
  type Programs,
  type Schedule,
  type Split,
  type WeightUnit,
} from "@/lib/training";
import { cn } from "@/lib/utils";
import { CloseButton } from "./close-button";
import { AddExerciseView, ProgramEditor } from "./program-editor";
import { RestTimesView, restSummary } from "./rest-times";
import { upsertSchedule } from "./settings-actions";
import { TargetView } from "./target-view";

export type SettingsData = {
  todayDow: number;
  schedule: Schedule;
  programs: Programs;
  exercises: ExerciseInfo[];
  unit: WeightUnit;
};

/** The sheet's views stack: closing the top one returns to the one below. */
type View =
  | { kind: "settings" }
  | { kind: "program"; split: Split }
  | { kind: "add"; split: Split }
  | { kind: "target"; id: number }
  | { kind: "rest" };

// The settings sheet behind Train's gear (DESIGN.md "06 · Settings sheet").
// One Drawer whose content is a stack of views (settings → program editor →
// add exercise or target, or rest times); the ✕ pops a view, swiping down closes the whole
// sheet.
export function SettingsSheet({ data }: { data: SettingsData }) {
  const [open, setOpen] = useState(false);
  const [stack, setStack] = useState<View[]>([{ kind: "settings" }]);
  const view = stack[stack.length - 1];
  const push = (v: View) => setStack((s) => [...s, v]);
  const pop = () => setStack((s) => s.slice(0, -1));
  const byId = new Map(data.exercises.map((e) => [e.id, e]));
  const todaySplit = data.schedule[data.todayDow];

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setStack([{ kind: "settings" }]);
      }}
    >
      <DrawerTrigger
        aria-label="Training settings"
        className="grid size-[50px] flex-none place-items-center rounded-full border border-hair bg-card text-green"
      >
        <Settings className="size-[22px]" strokeWidth={1.8} />
      </DrawerTrigger>
      <DrawerContent>
        <div className="overflow-y-auto px-gutter pb-[calc(env(safe-area-inset-bottom)+28px)]">
          {view.kind === "settings" && (
            <>
              <div className="flex items-center justify-between">
                <DrawerTitle className="text-sheet font-extrabold">Weekly Schedule</DrawerTitle>
                <CloseButton label="Close settings" onClick={() => setOpen(false)} />
              </div>
              <DrawerDescription className="mt-1.5 mb-[18px] text-[16px] font-medium text-muted-foreground">
                Set the split for each day. Rest counts as complete.
              </DrawerDescription>
              {/* Keyed on the saved schedule so the draft resets after a save
                  or when the sheet reopens with fresh data. */}
              <ScheduleEditor key={data.schedule.join()} schedule={data.schedule} todayDow={data.todayDow} />

              <h3 className="mt-9 text-sheet font-extrabold">Program</h3>
              <p className="mt-1.5 mb-2 text-[16px] font-medium text-muted-foreground">
                The exercises each split runs. Changes apply to every future session.
              </p>
              {SPLITS.map((split) => {
                const n = data.programs[split].length;
                return (
                  <button
                    key={split}
                    type="button"
                    onClick={() => push({ kind: "program", split })}
                    className="mt-2.5 flex w-full items-center justify-between rounded-card border border-hair px-5 py-[18px] text-left"
                  >
                    <span>
                      <b className="block text-[20px] font-extrabold tracking-[-0.03em]">{SPLIT_LABEL[split]}</b>
                      <span className="text-[14px] font-medium text-muted-foreground">
                        {n} {n === 1 ? "exercise" : "exercises"}
                        {todaySplit === split ? " · today" : ""}
                      </span>
                    </span>
                    <ChevronRight className="size-5 text-green" strokeWidth={2} />
                  </button>
                );
              })}

              <h3 className="mt-9 text-sheet font-extrabold">Rest</h3>
              <p className="mt-1.5 mb-2 text-[16px] font-medium text-muted-foreground">
                The timer that starts when you log a set.
              </p>
              <button
                type="button"
                onClick={() => push({ kind: "rest" })}
                className="mt-2.5 flex w-full items-center justify-between rounded-card border border-hair px-5 py-[18px] text-left"
              >
                <span>
                  <b className="block text-[20px] font-extrabold tracking-[-0.03em]">Rest times</b>
                  <span className="text-[14px] font-medium text-muted-foreground tabular-nums">
                    {restSummary(data.exercises)}
                  </span>
                </span>
                <ChevronRight className="size-5 text-green" strokeWidth={2} />
              </button>
            </>
          )}

          {view.kind === "rest" && <RestTimesView exercises={data.exercises} onBack={pop} />}

          {view.kind === "program" && (
            <ProgramEditor
              key={view.split}
              split={view.split}
              ids={data.programs[view.split]}
              byId={byId}
              unit={data.unit}
              todaySplit={todaySplit}
              onBack={pop}
              onSwitch={(split) => setStack((s) => [...s.slice(0, -1), { kind: "program", split }])}
              onAdd={() => push({ kind: "add", split: view.split })}
              onTarget={(id) => push({ kind: "target", id })}
            />
          )}

          {view.kind === "add" && (
            <AddExerciseView
              split={view.split}
              ids={data.programs[view.split]}
              exercises={data.exercises}
              unit={data.unit}
              onBack={pop}
            />
          )}

          {view.kind === "target" && byId.has(view.id) && (
            <TargetExercise exercise={byId.get(view.id)!} unit={data.unit} onBack={pop} />
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

/** Keyed on the saved target so the draft resets once a save lands. */
function TargetExercise({ exercise, unit, onBack }: { exercise: ExerciseInfo; unit: WeightUnit; onBack: () => void }) {
  const key = [exercise.id, exercise.targetSets, exercise.targetReps, exercise.targetWeightKg, exercise.weightStepKg].join();
  return <TargetView key={key} exercise={exercise} unit={unit} onBack={onBack} />;
}

const OPTIONS: (Split | null)[] = ["upper", "lower", null];

function ScheduleEditor({ schedule, todayDow }: { schedule: Schedule; todayDow: number }) {
  const [draft, setDraft] = useState<Schedule>(schedule);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const changed = draft.some((v, i) => v !== schedule[i]);

  function save() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await upsertSchedule(draft);
        if (!result.ok) setError(result.error);
      } catch {
        setError("No connection. The schedule wasn't saved.");
      }
    });
  }

  return (
    <>
      <div className="flex flex-col">
        {WEEK_ORDER.map((dow) => (
          <div
            key={dow}
            className={cn(
              "-mx-2.5 grid grid-cols-[54px_1fr] items-center rounded-[20px] px-2.5 py-[7px]",
              dow === todayDow && "bg-lime-tint",
            )}
          >
            <b className="text-[17px] font-bold">{DAY_LABEL[dow]}</b>
            <div role="radiogroup" aria-label={`${DAY_LABEL[dow]} split`} className="flex gap-1 rounded-full bg-field p-[5px]">
              {OPTIONS.map((option) => {
                const on = draft[dow] === option;
                return (
                  <button
                    key={option ?? "rest"}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setDraft((d) => d.map((v, i) => (i === dow ? option : v)))}
                    className={cn(
                      "h-[38px] flex-1 rounded-full text-[14px] font-semibold text-muted-foreground transition-colors",
                      on && "bg-lime font-bold text-green",
                    )}
                  >
                    {option ? SPLIT_LABEL[option] : "Rest"}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-meta text-destructive">
          {error}
        </p>
      )}
      <Button
        type="button"
        onClick={save}
        disabled={!changed || pending}
        className="mt-[22px] h-primary w-full rounded-full text-row font-bold disabled:bg-[#ECECE7] disabled:text-[#B9BBB4] disabled:opacity-100"
      >
        {pending ? "Saving…" : changed ? "Save schedule" : "Schedule saved"}
      </Button>
    </>
  );
}
