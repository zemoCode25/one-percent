"use client";

import { History } from "lucide-react";
import { useState } from "react";
import type { WorkoutHistoryItem } from "@/lib/progress";
import type { WeightUnit } from "@/lib/training";
import { WorkoutRow } from "../workout-row";
import { SeeAll } from "./see-all";

// The latest finished workouts on Training progress (DESIGN.md §05); the rest are on
// Workout records. A row opens its sets.
export function HistoryCard({
  history,
  count,
  unit,
}: {
  history: WorkoutHistoryItem[];
  count: number;
  unit: WeightUnit;
}) {
  const [openId, setOpenId] = useState<number | null>(null);

  return (
    <section className="rounded-card border border-hair bg-card p-5" aria-labelledby="history-h">
      <h2 id="history-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
        <History className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
        Recent workouts
      </h2>
      <ul className="mt-3 divide-y divide-hair border-t border-hair">
        {history.map((w) => (
          <WorkoutRow
            key={w.id}
            workout={w}
            unit={unit}
            open={openId === w.id}
            onToggle={() => setOpenId(openId === w.id ? null : w.id)}
          />
        ))}
      </ul>
      <SeeAll show="workouts" count={count} noun="workouts" />
    </section>
  );
}
