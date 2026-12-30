import { LoadingLabel } from "@/components/loading-label";
import { Screen } from "@/components/screen";
import { Block, BlockRow } from "@/components/skeleton";

export default function WorkoutRecordsLoading() {
  return (
    <Screen title="Workout records" back={{ href: "/train/progress", label: "Training progress" }}>
      <LoadingLabel>Loading workout records</LoadingLabel>
      <Block className="h-[46px] rounded-full" />
      <div className="mt-4 flex items-center justify-between gap-3">
        <Block className="h-3.5 w-20" />
        <Block className="h-[46px] w-[204px] rounded-full" />
      </div>
      <Block className="mt-6 mb-3 h-[27px] w-32" />
      <div className="divide-y divide-hair rounded-card border border-hair bg-card px-4">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <BlockRow key={i} className="h-[70px]" />
        ))}
      </div>
    </Screen>
  );
}
