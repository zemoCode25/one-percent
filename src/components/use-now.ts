"use client";

import { useEffect, useMemo, useState } from "react";
import type { Now } from "@/lib/calendar";
import { localDate, localMinutes } from "@/lib/day";

/**
 * The current local day and minute, kept fresh while the screen is open and
 * as soon as the app comes back to the front. Starts from the server's clock
 * so the first render matches.
 */
export function useNow(timeZone: string, initialNow: number): Now {
  const [at, setAt] = useState(initialNow);
  useEffect(() => {
    const tick = () => setAt(Date.now());
    const timer = setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return useMemo(
    () => ({ today: localDate(timeZone, new Date(at)), minute: localMinutes(timeZone, new Date(at)) }),
    [timeZone, at],
  );
}
