"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRest } from "@/lib/rest-timer";
import { SPLIT_LABEL } from "@/lib/training";
import { formatElapsed, type ActiveSessionSummary } from "@/lib/workout";
import { RestBar } from "./rest-bar";
import { SessionTimer } from "./session-timer";

// Floating pill above the tab bar whenever an active workout session is
// minimised. Tapping it resumes. On /train itself, only the rest timer shows,
// while one is running.
export function MiniSessionBar({
  session,
  initialNow,
}: {
  session: ActiveSessionSummary | null;
  initialNow: number;
}) {
  const pathname = usePathname();
  const rest = useRest(session?.id);
  if (!session) return null;
  if (pathname === "/train") return rest && <RestBar rest={rest} />;

  return (
    <Link
      href="/train"
      aria-label={`Resume ${SPLIT_LABEL[session.split]} session`}
      className="fixed inset-x-4 bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+12px)] z-30 flex h-[58px] items-center gap-2.5 rounded-full bg-green px-5 font-bold text-white"
    >
      <span
        aria-hidden
        className="size-2.5 flex-none rounded-full bg-lime animate-breathe motion-reduce:animate-none"
      />
      <span>{SPLIT_LABEL[session.split]}</span>
      {rest ? (
        <span className="font-semibold text-[#CFE3C2] tabular-nums">
          {rest.phase === "done" ? "Rest done" : `Rest ${formatElapsed(rest.left * 1000)}`}
        </span>
      ) : (
        <SessionTimer
          startedAt={session.startedAt}
          initialNow={initialNow}
          className="font-semibold text-[#CFE3C2] tabular-nums"
        />
      )}
      <span className="ml-auto inline-flex items-center gap-0.5 text-lime">
        Resume
        <ChevronRight className="size-4" strokeWidth={2.4} />
      </span>
    </Link>
  );
}
