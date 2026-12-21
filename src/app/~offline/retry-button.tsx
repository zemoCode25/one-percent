"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

// The root layout turns off Serwist's reload-on-online (it would wipe open
// sheets on every other page), so this page reloads itself instead: it holds
// no state, and the real page loads as soon as the signal is back.
export function RetryButton() {
  useEffect(() => {
    const reload = () => window.location.reload();
    window.addEventListener("online", reload);
    return () => window.removeEventListener("online", reload);
  }, []);
  return (
    <Button
      type="button"
      onClick={() => window.location.reload()}
      className="h-primary w-full rounded-full text-row font-bold"
    >
      Try again
    </Button>
  );
}
