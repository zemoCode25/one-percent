import { Check } from "lucide-react";
import Link from "next/link";
import { SPLIT_LABEL, type Split } from "@/lib/training";
import { cn } from "@/lib/utils";

// Today's split card (DESIGN.md "01 · Today"): an empty ring on a scheduled
// day, a lime check on a rest day, which counts as complete. Tapping it opens
// Train. The running and done states arrive with session logging (Phase 6).
export function SplitCard({ split, exerciseCount }: { split: Split | null; exerciseCount: number }) {
  const rest = split === null;
  return (
    <Link
      href="/train"
      className="mt-3.5 flex w-full items-center gap-4 rounded-card border border-hair bg-card px-[22px] py-[18px]"
    >
      <span
        aria-hidden
        className={cn(
          "grid size-[30px] flex-none place-items-center rounded-full border-2 text-green",
          rest ? "border-lime bg-lime" : "border-[#D5D8CE]",
        )}
      >
        {rest && <Check className="size-4" strokeWidth={3} />}
      </span>
      <span>
        <b className="block text-[19px] font-bold tracking-[-0.02em]">{rest ? "Rest day" : `${SPLIT_LABEL[split]} day`}</b>
        <span className="mt-0.5 block text-[15px] font-medium text-muted-foreground">
          {rest
            ? "Counts as complete for your streak"
            : `Scheduled · ${exerciseCount} ${exerciseCount === 1 ? "exercise" : "exercises"}`}
        </span>
      </span>
    </Link>
  );
}
