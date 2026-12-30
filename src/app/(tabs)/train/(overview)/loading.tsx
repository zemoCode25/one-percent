import { Calendar } from "lucide-react";
import { LoadingLabel } from "@/components/loading-label";
import { Screen } from "@/components/screen";
import { Block, BlockRow } from "@/components/skeleton";
import { TRAIN_CARD_WEEKS } from "@/lib/grid";

// Train while its data is on its way. Next fetches this once, ahead of time, so
// it holds both shapes and the tabs layout's data-session picks one: the
// session logger is dark, and a light screen before it would flash. In the
// (overview) group so it doesn't also cover Training progress.
export default function TrainLoading() {
  return (
    <>
      <div className="contents group-data-session/tabs:hidden">
        <IdleSkeleton />
      </div>
      <div className="hidden group-data-session/tabs:contents">
        <SessionSkeleton />
      </div>
    </>
  );
}

function IdleSkeleton() {
  return (
    <Screen title="Train" action={<Block className="size-[50px] rounded-full" />}>
      <LoadingLabel>Loading training</LoadingLabel>
      <div className="mb-5 rounded-card border border-hair bg-card py-4 pr-4 pl-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-[16px] font-bold tracking-[-0.015em]">
            <Calendar className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
            Activity
          </span>
          <Block className="h-3 w-[110px]" />
        </div>
        <div
          aria-hidden
          className="mr-1 grid grid-flow-col grid-rows-7 gap-[3px] animate-breathe motion-reduce:animate-none"
          style={{ gridTemplateColumns: `repeat(${TRAIN_CARD_WEEKS}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: TRAIN_CARD_WEEKS * 7 }, (_, i) => (
            <i key={i} className="aspect-square rounded-[3px] bg-i0" />
          ))}
        </div>
      </div>
      <Block className="mt-2 h-[calc(clamp(50px,17.3vw,73px)+6px)] w-3/5" />
      <div className="mt-2 flex gap-2">
        <Block className="h-8 w-28 rounded-full" />
        <Block className="h-8 w-24 rounded-full" />
      </div>
      <Block className="mt-5 h-primary w-full rounded-full" />
      <h2 className="mt-7 mb-3 flex h-6 items-center text-eyebrow text-muted-foreground uppercase">Today&apos;s plan</h2>
      <div className="divide-y divide-hair rounded-card border border-hair bg-card px-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <BlockRow key={i} className="h-[68px]" />
        ))}
      </div>
    </Screen>
  );
}

function SessionSkeleton() {
  const onDark = "bg-white/14";
  return (
    <main className="flex flex-1 flex-col">
      <LoadingLabel>Loading your session</LoadingLabel>
      <div className="rounded-b-sheet bg-deep px-gutter pt-[calc(env(safe-area-inset-top)+12px)] pb-5">
        <div className="flex items-center justify-between">
          <Block className={`size-10 rounded-full ${onDark}`} />
          <Block className={`h-10 w-[170px] rounded-full ${onDark}`} />
        </div>
        <Block className={`mt-4 h-[45px] w-36 ${onDark}`} />
        <Block className={`mt-2.5 h-[18px] w-28 ${onDark}`} />
      </div>
      <div className="px-gutter">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="mt-3 rounded-card border border-hair bg-card px-5">
            <BlockRow className="h-[78px]" />
          </div>
        ))}
      </div>
    </main>
  );
}
