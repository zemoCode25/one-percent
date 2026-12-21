import { Check } from "lucide-react";
import Link from "next/link";
import { SessionTimer } from "@/components/session-timer";
import { SPLIT_LABEL, type Split } from "@/lib/training";
import { cn } from "@/lib/utils";
import type { ActiveSessionSummary } from "@/lib/workout";

// Today's split card (DESIGN.md "01 · Today"):
// - Active session: lime ring + breathing lime dot, live timer
// - Done today: lime check + "Done · logged today"
// - Rest day: lime check + "Counts as complete for your streak"
// - Scheduled: empty ring + exercise count from Today's plan / program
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
      className="mt-3.5 flex w-full items-center gap-4 rounded-card border border-hair bg-card px-[22px] py-[18px]"
    >
      <span
        aria-hidden
        className={cn(
          "grid size-[30px] flex-none place-items-center rounded-full border-2 text-green",
          isRest || isDone
            ? "border-lime bg-lime"
            : isLive
              ? "border-lime bg-transparent"
              : "border-[#D5D8CE]",
        )}
      >
        {(isRest || isDone) && <Check className="size-4" strokeWidth={3} />}
        {isLive && (
          <span className="size-2.5 rounded-full bg-lime animate-breathe motion-reduce:animate-none" />
        )}
      </span>
      <span>
        <b className="block text-[19px] font-bold tracking-[-0.02em]">
          {displaySplit ? `${SPLIT_LABEL[displaySplit]} day` : "Rest day"}
        </b>
        <span className="mt-0.5 block text-[15px] font-medium text-muted-foreground">
          {isLive ? (
            <>
              In progress ·{" "}
              <SessionTimer
                startedAt={activeSession.startedAt}
                initialNow={initialNow}
                className="tabular-nums"
              />
            </>
          ) : isDone ? (
            "Done · logged today"
          ) : isRest ? (
            "Counts as complete for your streak"
          ) : (
            `Scheduled · ${exerciseCount} ${exerciseCount === 1 ? "exercise" : "exercises"}`
          )}
        </span>
      </span>
    </Link>
  );
}
