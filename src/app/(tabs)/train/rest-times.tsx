"use client";

import { Minus, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { REST_LIMITS, REST_STEP, SPLIT_LABEL, SPLITS, type ExerciseInfo } from "@/lib/training";
import { formatElapsed } from "@/lib/workout";
import { CloseButton } from "./close-button";
import { updateRestTimes } from "./settings-actions";
import { MiniButton } from "./target-view";

const clamp = (s: number) => Math.min(REST_LIMITS[1], Math.max(REST_LIMITS[0], s));
const clock = (seconds: number) => formatElapsed(seconds * 1000);

/** The line under "Rest times" in Settings. */
export function restSummary(exercises: ExerciseInfo[]): string {
  if (exercises.length === 0) return "No exercises";
  const all = exercises.map((e) => e.defaultRestSeconds);
  const [lo, hi] = [Math.min(...all), Math.max(...all)];
  return lo === hi ? `${clock(lo)} for every exercise` : `${clock(lo)} to ${clock(hi)}`;
}

// Settings → Rest times: how long the timer runs after a set, for all
// exercises at once or one by one. Applies from the next session.
export function RestTimesView({ exercises, onBack }: { exercises: ExerciseInfo[]; onBack: () => void }) {
  const [draft, setDraft] = useState<Record<number, number>>(() =>
    Object.fromEntries(exercises.map((e) => [e.id, e.defaultRestSeconds])),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const changes = exercises
    .filter((e) => draft[e.id] !== e.defaultRestSeconds)
    .map((e) => ({ id: e.id, seconds: draft[e.id] }));
  const values = Object.values(draft);
  const same = values.every((v) => v === values[0]);

  function stepAll(by: -1 | 1) {
    setDraft((d) => {
      const next = clamp(Math.max(...Object.values(d)) + by * REST_STEP);
      return Object.fromEntries(Object.keys(d).map((id) => [id, next]));
    });
  }

  function save() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await updateRestTimes(changes);
        if (!result.ok) setError(result.error);
      } catch {
        setError("No connection. The rest times weren't saved.");
      }
    });
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <DrawerTitle className="text-sheet font-extrabold">Rest times</DrawerTitle>
        <CloseButton label="Back" onClick={onBack} />
      </div>
      <DrawerDescription className="mt-1.5 mb-2.5 text-[16px] font-medium text-muted-foreground">
        Rest after each set, in minutes and seconds.
      </DrawerDescription>

      {values.length > 0 && <RestRow label="All exercises" value={same ? clock(values[0]) : "Mixed"} onStep={stepAll} />}
      {SPLITS.map((group) => (
        <div key={group}>
          <p className="mt-5 mb-1 text-eyebrow text-muted-foreground uppercase">{SPLIT_LABEL[group]}</p>
          {exercises
            .filter((e) => e.group === group)
            .map((e) => (
              <RestRow
                key={e.id}
                label={e.name}
                value={clock(draft[e.id])}
                onStep={(by) => setDraft((d) => ({ ...d, [e.id]: clamp(d[e.id] + by * REST_STEP) }))}
              />
            ))}
        </div>
      ))}

      {error && (
        <p role="alert" className="mt-3 text-meta text-destructive">
          {error}
        </p>
      )}
      <Button
        type="button"
        onClick={save}
        disabled={changes.length === 0 || pending}
        className="mt-[22px] h-primary w-full rounded-full text-row font-bold disabled:bg-[#ECECE7] disabled:text-[#B9BBB4] disabled:opacity-100"
      >
        {pending ? "Saving…" : changes.length > 0 ? "Save rest times" : "Rest times saved"}
      </Button>
    </>
  );
}

function RestRow({ label, value, onStep }: { label: string; value: string; onStep: (by: -1 | 1) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-hair py-3 text-[15px] font-semibold">
      <span className="min-w-0">{label}</span>
      <div className="flex flex-none items-center gap-1.5">
        <MiniButton label={`Less rest, ${label}`} onClick={() => onStep(-1)}>
          <Minus />
        </MiniButton>
        <b aria-label={`Rest, ${label}`} className="w-[56px] text-center text-[18px] font-extrabold tabular-nums">
          {value}
        </b>
        <MiniButton label={`More rest, ${label}`} onClick={() => onStep(1)}>
          <Plus />
        </MiniButton>
      </div>
    </div>
  );
}
