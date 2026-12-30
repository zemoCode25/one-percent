import { ChevronDown, Trophy } from "lucide-react";
import type { ReactNode } from "react";
import type { WorkoutHistoryItem } from "@/lib/progress";
import { plural, setText } from "@/lib/share-picture";
import { SPLIT_LABEL, type WeightUnit } from "@/lib/training";
import { cn } from "@/lib/utils";

/** A finished workout in a list. A tap opens its sets, with `children` below them. */
export function WorkoutRow({
  workout: w,
  unit,
  open,
  onToggle,
  children,
}: {
  workout: WorkoutHistoryItem;
  unit: WeightUnit;
  open: boolean;
  onToggle: () => void;
  children?: ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`workout-${w.id}`}
        onClick={onToggle}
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
      <div id={`workout-${w.id}`} hidden={!open} className="pb-3">
        {open && (
          <>
            <ul className="rounded-field bg-field px-4 py-1.5">
              {w.exercises.map((ex) => (
                <li key={ex.id} className="flex items-baseline justify-between gap-4 py-1.5 text-[14px]">
                  <span className="font-semibold">
                    {ex.name}
                    {ex.record && (
                      <Trophy
                        role="img"
                        aria-label="Record"
                        className="ml-1.5 inline size-[15px] align-[-2px] text-green-soft"
                        strokeWidth={2.2}
                      />
                    )}
                  </span>
                  <span className="text-right font-medium text-ink-soft tabular-nums">
                    {ex.sets.map((s, i) => (
                      <span key={i} className="block whitespace-nowrap">
                        {setText(s, unit)}
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            {children}
          </>
        )}
      </div>
    </li>
  );
}
