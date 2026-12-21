"use client";

import { useEffect, useState } from "react";
import { formatElapsed } from "@/lib/workout";

// Live m:ss elapsed timer for an active workout session. Uses `initialNow`
// from the server so SSR and the first client paint agree with no flicker.
export function SessionTimer({
  startedAt,
  initialNow,
  className,
}: {
  startedAt: string;
  initialNow: number;
  className?: string;
}) {
  const startMs = Date.parse(startedAt);
  const [now, setNow] = useState(initialNow);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return <span className={className}>{formatElapsed(now - startMs)}</span>;
}
