"use client";

import { Minus, Plus } from "lucide-react";
import { useState, useSyncExternalStore, useTransition } from "react";
import { COLORS, MODES, parseTheme, savedTheme, setTheme, subscribeTheme } from "@/lib/theme";
import { GOAL_LIMITS, type Goals, type WeightUnit } from "@/lib/training";
import { cn } from "@/lib/utils";
import { setWeightUnit, updateGoals } from "../train/settings-actions";
import { MiniButton } from "../train/target-view";

const OFFLINE = "No connection. The change wasn't saved.";

// Weekly goals, weight unit and theme on Profile (DESIGN.md §17). Each control
// saves on tap: the theme on this phone, the rest to the account.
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
    <div className="flex flex-col gap-cards">
      <section className="rounded-card border border-hair bg-card p-5">
        <Label title="Goals" hint="Weekly targets" />
        <GoalRow label="Workouts per week" value={goals.workouts} onStep={(d) => stepGoal("workouts", d)} />
        <GoalRow label="Tasks per week" value={goals.todos} onStep={(d) => stepGoal("todos", d * 5)} last />
      </section>

      <section className="grid gap-5 rounded-card border border-hair bg-card p-5">
        <h2 className="-mb-2 text-[16px] font-bold">Customization</h2>
        <div>
          <Label title="Weight unit" hint="Stored in kg" sub />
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
                  unit === u && "bg-lime font-bold text-on-lime",
                )}
              >
                {u}
              </button>
            ))}
          </div>
        </div>
        <ThemePicker />
      </section>

      {error && (
        <p role="alert" className="text-meta text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1);

function ThemePicker() {
  const theme = parseTheme(useSyncExternalStore(subscribeTheme, savedTheme, () => null));
  return (
    <div>
      <Label title="Color scheme" hint="On this phone" sub />
      <div role="radiogroup" aria-label="Light or dark" className="flex gap-1 rounded-full bg-field p-[5px]">
        {MODES.map((mode) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={theme.mode === mode}
            onClick={() => setTheme({ ...theme, mode })}
            className={cn(
              "h-[38px] flex-1 rounded-full text-[14px] font-semibold text-muted-foreground",
              theme.mode === mode && "bg-lime font-bold text-on-lime",
            )}
          >
            {capitalize(mode)}
          </button>
        ))}
      </div>
      <div role="radiogroup" aria-label="Color" className="mt-3 grid grid-cols-4 gap-2">
        {COLORS.map((color) => (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={theme.color === color}
            onClick={() => setTheme({ ...theme, color })}
            className={cn(
              "grid justify-items-center gap-1.5 rounded-field pt-2.5 pb-2 text-[13px] font-semibold text-muted-foreground",
              theme.color === color && "bg-lime-tint font-bold text-green inset-ring-[1.5px] inset-ring-lime",
            )}
          >
            {/* data-color gives the swatch its own theme's colors. */}
            <span
              aria-hidden
              data-color={color}
              className="size-[34px] rounded-full border border-hair bg-[linear-gradient(135deg,var(--lime)_50%,var(--deep)_50%)]"
            />
            {capitalize(color)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A card's title, or with `sub` the name of one setting inside it. */
function Label({ title, hint, sub }: { title: string; hint?: string; sub?: boolean }) {
  return (
    <div className="mb-2.5 flex items-center justify-between">
      <b className={sub ? "text-[14px] font-semibold text-ink-soft" : "text-[16px] font-bold"}>{title}</b>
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
        "flex items-center justify-between gap-3 py-3 text-[15px] font-semibold",
        last ? "pb-0" : "border-b border-hair",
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
