import { MiniSessionBar } from "@/components/mini-session-bar";
import { TabBar } from "@/components/tab-bar";
import { isAuthenticated } from "@/lib/session";
import { getActiveSessionSummary } from "@/lib/session-reads";
import { cn } from "@/lib/utils";

// Layout for the tab screens. Bottom padding keeps content clear of the
// fixed tab bar (and the mini session bar when a workout is running) plus
// the home indicator.
export default async function TabsLayout({ children }: LayoutProps<"/">) {
  const now = new Date();
  const activeSession = (await isAuthenticated()) ? await getActiveSessionSummary() : null;

  return (
    <>
      <div
        className={cn(
          "flex flex-1 flex-col",
          activeSession
            ? "pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+76px)]"
            : "pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom))]",
        )}
      >
        {children}
      </div>
      <MiniSessionBar session={activeSession} initialNow={now.getTime()} />
      <TabBar />
    </>
  );
}
