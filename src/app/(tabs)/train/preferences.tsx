"use client";

import { Minus, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { GOAL_LIMITS, type Goals, type WeightUnit } from "@/lib/training";
import { cn } from "@/lib/utils";
import { setWeightUnit, updateGoals } from "./settings-actions";
import { MiniButton } from "./target-view";

const OFFLINE = "No connection. The change wasn't saved.";

// Preferences at the foot of the settings sheet (DESIGN.md §06): weight unit,
// weekly goals, theme and the app password. Each control saves on tap.
export function Preferences({ unit: savedUnit, goals: savedGoals }: { unit: WeightUnit; goals: Goals }) {
  const [unit, setUnit] = useState(savedUnit);
  const [goals, setGoals] = useState(savedGoals);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; error?: string }>, undo: () => void) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) {
          undo();
          setError(result.error ?? OFFLINE);
        }
      } catch {
        undo();
        setError(OFFLINE);
      }
    });
  }

  function chooseUnit(next: WeightUnit) {
    if (next === unit) return;
    const before = unit;
    setUnit(next);
    run(() => setWeightUnit(next), () => setUnit(before));
  }

  function stepGoal(key: keyof Goals, by: number) {
    const [lo, hi] = GOAL_LIMITS[key];
    const value = Math.min(hi, Math.max(lo, goals[key] + by));
    if (value === goals[key]) return;
    const before = goals;
    const next = { ...goals, [key]: value };
    setGoals(next);
    run(() => updateGoals(next), () => setGoals(before));
  }

  return (
    <div className="mt-[30px] grid gap-5 border-t border-hair pt-6">
      <div>
        <Label title="Weight unit" hint="Stored in kg" />
        <div role="radiogroup" aria-label="Weight unit" className="flex gap-1 rounded-full bg-field p-[5px]">
          {(["kg", "lb"] as const).map((u) => (
            <button
              key={u}
              type="button"
              role="radio"
              aria-checked={unit === u}
              onClick={() => chooseUnit(u)}
              className={cn(
                "h-[38px] flex-1 rounded-full text-[14px] font-semibold text-muted-foreground transition-colors",
                unit === u && "bg-lime font-bold text-green",
              )}
            >
              {u}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label title="Goals" hint="Weekly targets" />
        <GoalRow label="Workouts per week" value={goals.workouts} onStep={(d) => stepGoal("workouts", d)} />
        <GoalRow label="Tasks per week" value={goals.todos} onStep={(d) => stepGoal("todos", d * 5)} last />
      </div>

      {error && (
        <p role="alert" className="text-meta text-destructive">
          {error}
        </p>
      )}

      <div>
        <Label title="Theme" hint="Light" />
        <p className="text-[14px] font-medium text-muted-foreground">A dark theme is planned for later.</p>
      </div>

      <div>
        <Label title="App password" />
        <p className="text-[14px] font-medium text-muted-foreground">
          Set with the APP_PASSWORD environment variable in Vercel. Changing it signs out every device.
        </p>
      </div>
    </div>
  );
}

function Label({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-2.5 flex items-center justify-between">
      <b className="text-[16px] font-bold">{title}</b>
      {hint && <span className="text-[13px] font-medium text-muted-foreground">{hint}</span>}
    </div>
  );
}

function GoalRow({
  label,
  value,
  onStep,
  last,
}: {
  label: string;
  value: number;
  onStep: (by: -1 | 1) => void;
  last?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between py-3 text-[15px] font-semibold",
        !last && "border-b border-hair",
      )}
    >
      <span>{label}</span>
      <div className="flex items-center gap-1.5">
        <MiniButton label={`Fewer ${label.toLowerCase()}`} onClick={() => onStep(-1)}>
          <Minus />
        </MiniButton>
        <b aria-label={label} className="w-[34px] text-center text-[18px] font-extrabold tabular-nums">
          {value}
        </b>
        <MiniButton label={`More ${label.toLowerCase()}`} onClick={() => onStep(1)}>
          <Plus />
        </MiniButton>
      </div>
    </div>
  );
}
