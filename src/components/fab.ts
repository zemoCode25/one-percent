import { cn } from "@/lib/utils";

/** The lime add button on Today and Calendar. `raised` clears the mini session bar. */
export function fabClass(raised: boolean) {
  return cn(
    "fixed right-5 z-40 grid size-[60px] place-items-center rounded-full bg-lime text-green shadow-[0_12px_26px_-10px_rgba(90,170,40,.9)] transition-all active:scale-95",
    raised
      ? "bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+84px)]"
      : "bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+16px)]",
  );
}
