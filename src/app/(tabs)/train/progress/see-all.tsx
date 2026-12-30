import { ChevronRight } from "lucide-react";
import Link from "next/link";

/** Ends a short card on Training progress: opens Workout records on the same list. */
export function SeeAll({ show, count, noun }: { show: "workouts" | "records"; count: number; noun: string }) {
  return (
    <Link
      href={show === "records" ? "/train/records?show=records" : "/train/records"}
      aria-label={`See all ${count} ${noun}`}
      className="-mb-2 flex h-11 w-full items-center justify-center gap-1 border-t border-hair text-[15px] font-bold text-green-soft"
    >
      See all {count.toLocaleString("en-US")}
      <ChevronRight className="size-4" strokeWidth={2.2} aria-hidden />
    </Link>
  );
}
