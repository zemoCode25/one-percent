import { LoadingLabel } from "@/components/loading-label";
import { Screen } from "@/components/screen";
import { Block, BlockCard } from "@/components/skeleton";

export default function ProfileLoading() {
  return (
    <Screen title="Profile" back={{ href: "/", label: "Today" }}>
      <LoadingLabel>Loading your profile</LoadingLabel>
      <div className="mb-5 flex items-center gap-4">
        <Block className="size-[72px] flex-none rounded-full" />
        <div className="space-y-2.5">
          <Block className="h-5 w-36" />
          <Block className="h-3.5 w-48" />
        </div>
      </div>
      <div className="flex flex-col gap-cards">
        <BlockCard className="h-[181px]" />
        <BlockCard className="h-[346px]" />
        <BlockCard className="h-[128px]" />
      </div>
    </Screen>
  );
}
