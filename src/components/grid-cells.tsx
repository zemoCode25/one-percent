import type { Grid } from "@/lib/grid";
import { cn } from "@/lib/utils";

export const LEVEL_BG = ["bg-i0", "bg-i1", "bg-i2", "bg-i3", "bg-i4"] as const;
export const REST_RING = "shadow-[inset_0_0_0_1px_var(--border-strong)]";

/** The day squares of an activity grid; the caller supplies the CSS grid. */
export function GridCells({ grid, className }: { grid: Grid; className?: string }) {
  return grid.weeks.flat().map((c) => (
    <i
      key={c.date}
      title={c.future ? undefined : `${c.date}${c.today ? " · today" : ""}${c.rest ? " · rest day" : ""}`}
      className={cn(
        className,
        c.future ? "bg-transparent" : c.rest ? cn("bg-transparent", REST_RING) : LEVEL_BG[c.level],
        c.today && "outline-[1.5px] outline-offset-1 outline-green outline-solid",
      )}
    />
  ));
}
