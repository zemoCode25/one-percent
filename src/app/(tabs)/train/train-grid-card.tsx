import { Calendar, ChevronRight } from "lucide-react";
import Link from "next/link";
import { GridCells } from "@/components/grid-cells";
import { TRAIN_CARD_WEEKS, type Grid } from "@/lib/grid";

// Compact training grid under the Train title (DESIGN.md §02). The squares
// fill the card's width; the whole card opens Training progress.
export function TrainGridCard({ grid, sessions }: { grid: Grid; sessions: number }) {
  const count = `${sessions} ${sessions === 1 ? "session" : "sessions"}`;
  return (
    <Link
      href="/train/progress"
      aria-label={`${count} in the last 4 months. Open training progress`}
      className="mb-5 block rounded-card border border-hair bg-card py-4 pr-4 pl-5 transition-transform active:scale-[0.99]"
    >
      <span className="mb-3 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-[16px] font-bold tracking-[-0.015em]">
          <Calendar className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
          Activity
        </span>
        <span className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-muted-foreground tabular-nums">
          {count} · 4 mo
          <ChevronRight className="size-4" strokeWidth={2.2} aria-hidden />
        </span>
      </span>
      <span
        aria-hidden
        className="mr-1 grid grid-flow-col grid-rows-7 gap-[3px]"
        style={{ gridTemplateColumns: `repeat(${TRAIN_CARD_WEEKS}, minmax(0, 1fr))` }}
      >
        <GridCells grid={grid} className="aspect-square rounded-[3px]" />
      </span>
    </Link>
  );
}
