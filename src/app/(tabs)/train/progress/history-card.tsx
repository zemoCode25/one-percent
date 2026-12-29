"use client";

import { ChevronDown, History } from "lucide-react";
import { useState } from "react";
import { ShowMore } from "@/components/show-more";
import type { WorkoutHistoryItem } from "@/lib/progress";
import { SPLIT_LABEL, type WeightUnit } from "@/lib/training";
import { cn } from "@/lib/utils";

const STEP = 5;

const plural = (n: number, word: string) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

// The latest finished workouts on Training progress (DESIGN.md §05). A row opens its sets.
export function HistoryCard({ history, unit }: { history: WorkoutHistoryItem[]; unit: WeightUnit }) {
  const [shown, setShown] = useState(STEP);
  const [openId, setOpenId] = useState<number | null>(null);

  return (
    <section className="rounded-card border border-hair bg-card p-5" aria-labelledby="history-h">
      <h2 id="history-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
        <History className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
        Recent workouts
      </h2>
      <ul className="mt-3 divide-y divide-hair border-t border-hair">
        {history.slice(0, shown).map((w) => {
          const open = openId === w.id;
          return (
            <li key={w.id}>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`workout-${w.id}`}
                onClick={() => setOpenId(open ? null : w.id)}
                className="flex w-full items-center justify-between gap-3 py-3 text-left"
              >
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[16px] font-semibold tracking-[-0.015em]">
                    {w.label} · {SPLIT_LABEL[w.split]}
                    {w.records > 0 && (
                      <span className="rounded-full bg-lime-tint px-2 py-0.5 text-[11.5px] font-bold text-green-soft">
                        {plural(w.records, "record")}
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-[13px] font-medium text-muted-foreground tabular-nums">
                    {[
                      w.minutes !== null && `${w.minutes} min`,
                      plural(w.setCount, "set"),
                      w.volume > 0 && `${w.volume.toLocaleString("en-US")} ${unit}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <ChevronDown
                  aria-hidden
                  className={cn("size-[18px] shrink-0 text-green-soft transition-transform", open && "rotate-180")}
                  strokeWidth={2.2}
                />
              </button>
              <ul id={`workout-${w.id}`} hidden={!open} className="mb-3 rounded-field bg-field px-4 py-1.5">
                {w.exercises.map((ex) => (
                  <li key={ex.id} className="flex items-baseline justify-between gap-4 py-1.5 text-[14px]">
                    <span className="font-semibold">{ex.name}</span>
                    <span className="text-right font-medium text-ink-soft tabular-nums">
                      {ex.sets.map((s, i) => (
                        <span key={i} className="block whitespace-nowrap">
                          {s.weight === null ? plural(s.reps, "rep") : `${s.weight} ${unit} × ${s.reps}`}
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
      {history.length > shown && <ShowMore onClick={() => setShown(shown + STEP)}>Show more</ShowMore>}
    </section>
  );
}
