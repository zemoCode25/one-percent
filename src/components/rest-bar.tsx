"use client";

import { Check, X } from "lucide-react";
import { adjustRest, clearRest, type RestView } from "@/lib/rest-timer";
import { formatElapsed } from "@/lib/workout";

const PLACE =
  "fixed inset-x-4 bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+8px)] z-30 flex h-[58px] items-center overflow-hidden rounded-full font-bold";
const BUTTON = "relative h-11 min-w-11 rounded-full px-2 text-[15px] tabular-nums active:scale-95";

// The rest countdown on the session screen, above the tab bar (DESIGN.md "03 ·
// Active session"). Turns lime when the rest is over.
export function RestBar({ rest }: { rest: RestView }) {
  if (rest.phase === "done") {
    return (
      <div className={`${PLACE} gap-2.5 bg-lime pr-2 pl-5 text-on-lime`}>
        <Check className="size-[18px]" strokeWidth={2.8} aria-hidden />
        <span role="status" className="flex-1">
          Rest done
        </span>
        <button type="button" aria-label="Dismiss" onClick={clearRest} className={`${BUTTON} grid place-items-center`}>
          <X className="size-[18px]" strokeWidth={2.4} />
        </button>
      </div>
    );
  }
  return (
    <div className={`${PLACE} gap-1.5 bg-deep pr-2 pl-5 text-white`}>
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-full origin-left bg-white/12 transition-transform duration-1000 ease-linear motion-reduce:transition-none"
        style={{ transform: `scaleX(${rest.fraction})` }}
      />
      <span className="relative font-semibold text-on-deep">Rest</span>
      <b role="timer" aria-label="Rest left" className="relative flex-1 text-[22px] font-extrabold tracking-[-0.02em] tabular-nums">
        {formatElapsed(rest.left * 1000)}
      </b>
      <button type="button" aria-label="15 seconds less" onClick={() => adjustRest(-15)} className={BUTTON}>
        −15
      </button>
      <button type="button" aria-label="15 seconds more" onClick={() => adjustRest(15)} className={BUTTON}>
        +15
      </button>
      <button type="button" onClick={clearRest} className={`${BUTTON} text-on-deep`}>
        Skip
      </button>
    </div>
  );
}
