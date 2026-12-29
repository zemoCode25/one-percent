"use client";

import { Trophy } from "lucide-react";
import { useState } from "react";
import { ShowMore } from "@/components/show-more";
import type { PersonalRecord } from "@/lib/progress";
import type { WeightUnit } from "@/lib/training";

const SHOWN = 5;

/** "+2.5 kg", or "+1 rep" when the weight stayed the same. */
function gainText(gain: NonNullable<PersonalRecord["gain"]>, unit: WeightUnit): string {
  return gain.weight > 0 ? `+${gain.weight} ${unit}` : `+${gain.reps} ${gain.reps === 1 ? "rep" : "reps"}`;
}

// Each exercise's heaviest set ever on Training progress (DESIGN.md §05), latest first.
export function RecordsCard({ records, unit }: { records: PersonalRecord[]; unit: WeightUnit }) {
  const [all, setAll] = useState(false);

  return (
    <section className="rounded-card border border-hair bg-card p-5" aria-labelledby="records-h">
      <h2 id="records-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
        <Trophy className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
        Personal records
      </h2>
      <ul className="mt-3 divide-y divide-hair border-t border-hair">
        {(all ? records : records.slice(0, SHOWN)).map((r) => (
          <li key={r.exerciseId} className="flex items-center justify-between gap-3 py-3">
            <span className="min-w-0">
              <span className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.015em]">
                <span className="min-w-0 truncate">{r.name}</span>
                {r.isNew && (
                  <span className="shrink-0 rounded-full bg-lime px-2 py-0.5 text-[11.5px] font-bold text-on-lime">New</span>
                )}
              </span>
              <span className="mt-0.5 block text-[13px] font-medium text-muted-foreground tabular-nums">
                {r.label}
                {r.gain && ` · ${gainText(r.gain, unit)}`}
              </span>
            </span>
            <span className="shrink-0 text-[17px] font-extrabold tracking-[-0.02em] tabular-nums">
              {r.weight} {unit} <span className="font-semibold text-muted-foreground">× {r.reps}</span>
            </span>
          </li>
        ))}
      </ul>
      {!all && records.length > SHOWN && (
        <ShowMore onClick={() => setAll(true)}>{`Show all ${records.length}`}</ShowMore>
      )}
    </section>
  );
}
