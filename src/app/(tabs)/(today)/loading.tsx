import { LoadingLabel } from "@/components/loading-label";
import { Screen } from "@/components/screen";
import { Block, BlockRow } from "@/components/skeleton";

// Today while its data is on its way. In the (today) group so it covers this
// page only: beside the tabs layout, it would also show for the other tabs.
export default function TodayLoading() {
  return (
    <Screen
      title="Today"
      eyebrow={
        <span className="flex h-[21px] items-center">
          <Block className="h-3.5 w-[150px]" />
        </span>
      }
      action={<Block className="size-11 rounded-full" />}
    >
      <LoadingLabel>Loading today</LoadingLabel>
      <div className="today-card relative isolate h-[126px] overflow-hidden rounded-streak max-[340px]:h-[213px]" />
      <div className="mt-3 rounded-card border border-hair bg-card px-5 py-4">
        <BlockRow className="h-[46px] gap-4" round={<Block className="size-7 rounded-full" />} />
      </div>
      <h2 className="mt-7 mb-3 flex h-9 items-center text-section">Tasks</h2>
      <Block className="mb-2 h-3.5 w-16" />
      <div className="space-y-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-card border border-hair bg-card px-3.5">
            <BlockRow className="h-[56px]" round={<Block className="size-[26px] rounded-full" />} />
          </div>
        ))}
      </div>
    </Screen>
  );
}
