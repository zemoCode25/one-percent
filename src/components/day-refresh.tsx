"use client";

import { useOffline } from "next/offline";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useTransition } from "react";
import { useNow } from "@/components/use-now";
import { shouldRefreshDay } from "@/lib/day";

// When the local day changes while the app is open, or it comes back to the
// front on a later day, refetch the server data in place. One of these in the
// tabs layout covers every tab. router.refresh() keeps open sheets and unsaved
// edits, and re-renders the layout, which updates loadedDay and ends the check.
export function DayRefresh({
  timeZone,
  loadedDay,
  initialNow,
}: {
  timeZone: string;
  /** The local day the server data was read on. */
  loadedDay: string;
  initialNow: number;
}) {
  const router = useRouter();
  const offline = useOffline();
  const now = useNow(timeZone, initialNow);
  const [refreshing, startRefresh] = useTransition();
  const lastTry = useRef(-Infinity);

  const check = useEffectEvent((today: string) => {
    const at = performance.now();
    const visible = document.visibilityState === "visible";
    if (!shouldRefreshDay({ loadedDay, today, visible, offline, refreshing, sinceLastTry: at - lastTry.current })) return;
    lastTry.current = at;
    startRefresh(() => router.refresh());
  });

  // `now` changes on every clock tick and whenever the app comes to the front.
  useEffect(() => check(now.today), [now]);
  return null;
}
