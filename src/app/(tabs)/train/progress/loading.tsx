import { LoadingLabel } from "@/components/loading-label";
import { Screen } from "@/components/screen";
import { BlockCard, BlockStats } from "@/components/skeleton";

export default function TrainingProgressLoading() {
  return (
    <Screen title="Training progress" back={{ href: "/train", label: "Train" }}>
      <LoadingLabel>Loading training progress</LoadingLabel>
      <div className="flex flex-col gap-cards">
        <BlockStats />
        <BlockCard className="h-[229px]" />
        <BlockCard className="h-[144px]" />
        <BlockCard className="h-[334px]" />
      </div>
    </Screen>
  );
}
