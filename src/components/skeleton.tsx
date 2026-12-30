import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Pieces of the loading screens (each route's loading.tsx). Next fetches those
// ahead of time, so a tap shows one at once while the page's data is on its
// way. Keep each the same size as what replaces it, so nothing jumps.

/** A breathing placeholder block. Give it a size. */
export function Block({ className, style }: { className?: string; style?: { top: number; height: number } }) {
  return (
    <span
      aria-hidden
      className={cn("block rounded-lg bg-i0 animate-breathe motion-reduce:animate-none", className)}
      style={style}
    />
  );
}

/** A card with a title and one block filling the rest. Set its height. */
export function BlockCard({ className }: { className: string }) {
  return (
    <div className={cn("flex flex-col gap-5 rounded-card border border-hair bg-card p-5", className)}>
      <Block className="h-[18px] w-[130px] flex-none" />
      <Block className="flex-1" />
    </div>
  );
}

/** Rows of a card: a round thing, a title and a line under it. */
export function BlockRow({ round, className }: { round?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      {round}
      <div className="flex-1 space-y-2">
        <Block className="h-3.5 w-3/5" />
        <Block className="h-3 w-2/5" />
      </div>
    </div>
  );
}

/** Three figures, like StatsRow. */
export function BlockStats() {
  return (
    <div className="grid h-[83px] grid-cols-3 divide-x divide-hair rounded-card border border-hair bg-card">
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-2.5 px-3 py-4 min-[375px]:px-4">
          <Block className="h-6 w-11" />
          <Block className="h-3 w-4/5" />
        </div>
      ))}
    </div>
  );
}
