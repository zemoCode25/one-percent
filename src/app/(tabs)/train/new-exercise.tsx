"use client";

import { Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import {
  EXERCISE_NAME_MAX,
  REST_LIMITS,
  REST_STEP,
  SPLIT_LABEL,
  SPLITS,
  TARGET_LIMITS,
  exerciseSlug,
  type Split,
  type WeightUnit,
} from "@/lib/training";
import { formatElapsed } from "@/lib/workout";
import { CloseButton } from "./close-button";
import { createExercise } from "./settings-actions";
import {
  Segmented,
  StepRow,
  WeightRow,
  WeightStepPicker,
  clamp,
  clampKg,
  parseWeightText,
  toDisplay,
} from "./target-view";

/** Opens the form from an "add exercise" list. */
export function CreateExerciseButton({ disabled, onClick }: { disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="mt-3 flex h-[52px] w-full items-center justify-center gap-2 rounded-card border-[1.5px] border-dashed border-border-strong text-[15px] font-bold text-ink-soft transition-transform active:scale-[0.98] disabled:opacity-60"
    >
      <Plus className="size-[18px]" strokeWidth={2.2} />
      Create new exercise
    </button>
  );
}

// New exercise form (DESIGN.md "02 · Train"): name, split, Push/Pull, target,
// rest and weight step. It only creates the exercise; `onCreated` adds it to
// whatever list the form was opened from. The weight may stay empty.
export function NewExerciseView({
  split,
  unit,
  description,
  onBack,
  onCreated,
}: {
  split: Split;
  unit: WeightUnit;
  description: string;
  onBack: () => void;
  onCreated: (id: number) => void;
}) {
  const [name, setName] = useState("");
  const [group, setGroup] = useState<Split>(split);
  const [section, setSection] = useState<"push" | "pull">("push");
  const [sets, setSets] = useState(2);
  const [reps, setReps] = useState(8);
  const [weightText, setWeightText] = useState("");
  const [stepKg, setStepKg] = useState(2.5); // Q1 placeholder
  const [restSeconds, setRestSeconds] = useState(120); // Q2 placeholder
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const kg = parseWeightText(weightText, unit);

  function save() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await createExercise({
          name,
          group,
          section: group === "upper" ? section : null,
          sets,
          reps,
          kg,
          stepKg,
          restSeconds,
        });
        if (result.ok) onCreated(result.id);
        else setError(result.error);
      } catch {
        setError("No connection. The exercise wasn't saved.");
      }
    });
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <DrawerTitle className="text-sheet font-extrabold">New exercise</DrawerTitle>
        <CloseButton label="Back" onClick={onBack} />
      </div>
      <DrawerDescription className="mt-1.5 mb-4 text-[16px] font-medium text-muted-foreground">
        {description}
      </DrawerDescription>

      <input
        aria-label="Exercise name"
        placeholder="Exercise name"
        autoComplete="off"
        enterKeyHint="done"
        maxLength={EXERCISE_NAME_MAX}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        className="h-12 w-full rounded-field bg-field px-4 text-[16px] font-semibold outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-green"
      />

      <p className="mt-5 mb-2 text-eyebrow text-muted-foreground uppercase">Split</p>
      <Segmented
        label="Split"
        options={SPLITS.map((s) => ({ value: s, label: SPLIT_LABEL[s] }))}
        value={group}
        onChange={setGroup}
      />
      {group === "upper" && (
        <>
          <p className="mt-5 mb-2 text-eyebrow text-muted-foreground uppercase">Section</p>
          <Segmented
            label="Section"
            options={[
              { value: "push", label: "Push" },
              { value: "pull", label: "Pull" },
            ]}
            value={section}
            onChange={setSection}
          />
        </>
      )}

      <p className="mt-5 text-eyebrow text-muted-foreground uppercase">Target</p>
      <StepRow label="Sets" value={String(sets)} onStep={(by) => setSets((n) => clamp(n + by, TARGET_LIMITS.sets))} />
      <StepRow label="Reps" value={String(reps)} onStep={(by) => setReps((n) => clamp(n + by, TARGET_LIMITS.reps))} />
      <WeightRow
        unit={unit}
        text={weightText}
        onText={setWeightText}
        onBlur={() => setWeightText(toDisplay(kg, unit))}
        onStep={(by) => setWeightText(toDisplay(clampKg((kg ?? 0) + by * stepKg), unit))}
      />
      <StepRow
        label="Rest"
        value={formatElapsed(restSeconds * 1000)}
        valueClassName="w-[56px]"
        onStep={(by) => setRestSeconds((s) => clamp(s + by * REST_STEP, REST_LIMITS))}
      />
      <WeightStepPicker value={stepKg} onChange={setStepKg} />

      {error && (
        <p role="alert" className="mt-3 text-meta text-destructive">
          {error}
        </p>
      )}
      <Button
        type="button"
        onClick={save}
        disabled={exerciseSlug(name) === "" || pending}
        className="mt-[22px] h-primary w-full rounded-full text-row font-bold disabled:bg-[#ECECE7] disabled:text-[#B9BBB4] disabled:opacity-100"
      >
        {pending ? "Saving…" : "Create and add"}
      </Button>
    </>
  );
}
