"use client";

import { Minus, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import {
  KG_PER_LB,
  TARGET_LIMITS,
  WEIGHT_STEPS,
  formatWeight,
  type ExerciseInfo,
  type WeightUnit,
} from "@/lib/training";
import { cn } from "@/lib/utils";
import { CloseButton } from "./close-button";
import { updateExerciseTarget } from "./settings-actions";

const round2 = (n: number) => Math.round(n * 100) / 100;
export const clamp = (n: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, n));
export const clampKg = (kg: number) => round2(clamp(kg, TARGET_LIMITS.kg));
export const toDisplay = (kg: number | null, unit: WeightUnit) =>
  kg === null ? "" : String(round2(unit === "kg" ? kg : kg / KG_PER_LB));
/** A typed weight in kg, or null while the text isn't a number. */
export function parseWeightText(text: string, unit: WeightUnit): number | null {
  const value = Number(text.replace(",", "."));
  if (text.trim() === "" || !Number.isFinite(value)) return null;
  return clampKg(unit === "kg" ? value : value * KG_PER_LB);
}

// Target sheet (DESIGN.md "02 · Train"): Sets, Reps and Weight steppers plus
// the weight step, which matches the machine's stack. The weight can also be
// typed. "Save target" stays disabled until something changes; the change
// applies to every future session.
export function TargetView({
  exercise,
  unit,
  onBack,
}: {
  exercise: ExerciseInfo;
  unit: WeightUnit;
  onBack: () => void;
}) {
  const saved = {
    sets: exercise.targetSets,
    reps: exercise.targetReps,
    kg: exercise.targetWeightKg,
    stepKg: exercise.weightStepKg,
  };
  const [draft, setDraft] = useState(saved);
  const [weightText, setWeightText] = useState(toDisplay(saved.kg, unit));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const typedKg = parseWeightText(weightText, unit);
  const pendingKg = typedKg ?? draft.kg;
  const changed =
    draft.sets !== saved.sets || draft.reps !== saved.reps || pendingKg !== saved.kg || draft.stepKg !== saved.stepKg;

  function setKg(kg: number) {
    const next = clampKg(kg);
    setDraft((d) => ({ ...d, kg: next }));
    setWeightText(toDisplay(next, unit));
  }

  function commitTyped() {
    if (typedKg === null) setWeightText(toDisplay(draft.kg, unit));
    else setKg(typedKg);
  }

  function save() {
    setError(null);
    // Read the text too: Save can be tapped before the field's blur lands.
    const target = { id: exercise.id, ...draft, kg: pendingKg };
    if (pendingKg !== null) setKg(pendingKg);
    startTransition(async () => {
      try {
        const result = await updateExerciseTarget(target);
        if (!result.ok) setError(result.error);
      } catch {
        setError("No connection. The target wasn't saved.");
      }
    });
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <p className="text-eyebrow text-muted-foreground uppercase">Target</p>
        <CloseButton label="Back" onClick={onBack} />
      </div>
      <DrawerTitle className="mt-2.5 text-sheet font-extrabold">{exercise.name}</DrawerTitle>
      <DrawerDescription className="mt-1.5 mb-2.5 text-[16px] font-medium text-muted-foreground">
        Changes the target for every future session. Weight steps by {formatWeight(draft.stepKg, "kg")}.
      </DrawerDescription>

      <StepRow
        label="Sets"
        value={String(draft.sets)}
        onStep={(by) => setDraft((d) => ({ ...d, sets: clamp(d.sets + by, TARGET_LIMITS.sets) }))}
      />
      <StepRow
        label="Reps"
        value={String(draft.reps)}
        onStep={(by) => setDraft((d) => ({ ...d, reps: clamp(d.reps + by, TARGET_LIMITS.reps) }))}
      />
      <WeightRow
        unit={unit}
        text={weightText}
        onText={setWeightText}
        onBlur={commitTyped}
        onStep={(by) => setKg((pendingKg ?? 0) + by * draft.stepKg)}
      />
      <WeightStepPicker value={draft.stepKg} onChange={(stepKg) => setDraft((d) => ({ ...d, stepKg }))} />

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
        {pending ? "Saving…" : changed ? "Save target" : "Target saved"}
      </Button>
    </>
  );
}

/** Weight stepper whose value can also be typed. */
export function WeightRow({
  unit,
  text,
  onText,
  onBlur,
  onStep,
}: {
  unit: WeightUnit;
  text: string;
  onText: (text: string) => void;
  onBlur: () => void;
  onStep: (by: -1 | 1) => void;
}) {
  return (
    <StepRow label="Weight" onStep={onStep}>
      <span className="flex items-baseline gap-1">
        <input
          aria-label={`Weight in ${unit}`}
          inputMode="decimal"
          placeholder="–"
          value={text}
          onChange={(e) => onText(e.target.value)}
          onBlur={onBlur}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          className="w-[64px] bg-transparent text-center text-[18px] font-extrabold tabular-nums outline-none"
        />
        <span className="text-[13px] font-semibold text-muted-foreground">{unit}</span>
      </span>
    </StepRow>
  );
}

export function WeightStepPicker({ value, onChange }: { value: number; onChange: (stepKg: number) => void }) {
  return (
    <div className="border-b border-hair py-3">
      <p className="mb-2.5 text-[15px] font-semibold">Weight step</p>
      <Segmented
        label="Weight step in kg"
        options={WEIGHT_STEPS.map((step) => ({ value: step as number, label: String(step) }))}
        value={value}
        onChange={onChange}
      />
      <p className="mt-2 text-[13px] font-medium text-muted-foreground">In kg, to match the machine&apos;s stack.</p>
    </div>
  );
}

/** Pick one of a few options; the chosen one is lime. */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-full bg-field p-[5px]">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-[38px] flex-1 rounded-full text-[14px] font-semibold text-muted-foreground tabular-nums transition-colors",
            option.value === value && "bg-lime font-bold text-green",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function StepRow({
  label,
  value,
  valueClassName = "w-[34px]",
  onStep,
  children,
}: {
  label: string;
  value?: string;
  valueClassName?: string;
  onStep: (by: -1 | 1) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-hair py-3 text-[15px] font-semibold">
      <span>{label}</span>
      <div className="flex items-center gap-1.5">
        <MiniButton label={`Less ${label.toLowerCase()}`} onClick={() => onStep(-1)}>
          <Minus />
        </MiniButton>
        {children ?? (
          <b aria-label={label} className={cn("text-center text-[18px] font-extrabold tabular-nums", valueClassName)}>
            {value}
          </b>
        )}
        <MiniButton label={`More ${label.toLowerCase()}`} onClick={() => onStep(1)}>
          <Plus />
        </MiniButton>
      </div>
    </div>
  );
}

export function MiniButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-[34px] place-items-center rounded-full border border-hair text-green [&_svg]:size-3.5 [&_svg]:stroke-[2.4]"
    >
      {children}
    </button>
  );
}
