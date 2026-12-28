import { Check, ChevronRight } from "lucide-react";
import Link from "next/link";
import { SessionTimer } from "@/components/session-timer";
import { SPLIT_LABEL, type Split } from "@/lib/training";
import { cn } from "@/lib/utils";
import type { ActiveSessionSummary } from "@/lib/workout";

// Today's split card (Impeccable v2): concise status line, AA ring border,
// trailing chevron, and 4px scale padding.
export function SplitCard({
  split,
  exerciseCount,
  activeSession,
  doneToday,
  initialNow,
}: {
  split: Split | null;
  exerciseCount: number;
  activeSession: ActiveSessionSummary | null;
  doneToday: boolean;
  initialNow: number;
}) {
  const isLive = activeSession !== null;
  const isRest = !isLive && split === null;
  const isDone = !isLive && !isRest && doneToday;
  const displaySplit = isLive ? activeSession.split : split;

  return (
    <Link
      href="/train"
      className="mt-3 flex w-full items-center gap-4 rounded-card border border-hair bg-card px-5 py-4 transition-transform active:scale-[0.98]"
    >
      <span
        aria-hidden
        className={cn(
          "grid size-7 flex-none place-items-center rounded-full border-2 text-on-lime",
          isRest || isDone
            ? "border-lime bg-lime"
            : isLive
              ? "border-lime bg-transparent"
              : "border-ring-border",
        )}
      >
        {(isRest || isDone) && <Check className="size-[15px]" strokeWidth={3} />}
        {isLive && (
          <span className="size-2.5 rounded-full bg-lime animate-breathe motion-reduce:animate-none" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-[18px] leading-tight font-bold tracking-[-0.02em]">
          {displaySplit ? `${SPLIT_LABEL[displaySplit]} day` : "Rest day"}
        </b>
        <span className="mt-0.5 block text-[14px] font-medium text-muted-foreground">
          {isLive ? (
            <>
              Live ·{" "}
              <SessionTimer
                startedAt={activeSession.startedAt}
                initialNow={initialNow}
                className="tabular-nums"
              />
            </>
          ) : isDone ? (
            "Done today"
          ) : isRest ? (
            "Streak protected"
          ) : (
            `${exerciseCount} ${exerciseCount === 1 ? "exercise" : "exercises"}`
          )}
        </span>
      </span>
      <ChevronRight className="size-[18px] flex-none text-muted-2" strokeWidth={2.2} aria-hidden />
    </Link>
  );
}
