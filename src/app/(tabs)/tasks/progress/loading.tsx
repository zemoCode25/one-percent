import { LoadingLabel } from "@/components/loading-label";
import { Screen } from "@/components/screen";
import { BlockCard, BlockStats } from "@/components/skeleton";

export default function TaskProgressLoading() {
  return (
    <Screen title="Task progress" back={{ href: "/", label: "Today" }}>
      <LoadingLabel>Loading task progress</LoadingLabel>
      <div className="flex flex-col gap-cards">
        <BlockStats />
        <BlockCard className="h-[343px]" />
        <BlockCard className="h-[221px]" />
        <BlockCard className="h-[229px]" />
      </div>
    </Screen>
  );
}
