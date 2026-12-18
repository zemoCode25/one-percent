import { TabBar } from "@/components/tab-bar";

// Layout for the tab screens. Bottom padding keeps content clear of the
// fixed tab bar and the home indicator.
export default function TabsLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <div className="flex flex-1 flex-col pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom))]">
        {children}
      </div>
      <TabBar />
    </>
  );
}
