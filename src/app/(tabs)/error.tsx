"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

// Error boundary for the tab screens: if a screen can't load (usually the
// database couldn't be reached), show a calm message in place of the screen
// with a retry, and keep the tab bar from the layout. Offline navigations
// never get here; the service worker serves /~offline for those.
export default function TabsError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col justify-center px-gutter">
      <p className="text-eyebrow text-muted-foreground uppercase">Something went wrong</p>
      <h1 className="mt-2 text-title">Couldn&apos;t load this</h1>
      <p className="mt-3 text-meta text-muted-foreground">
        The data didn&apos;t come through. Check your connection and try again.
      </p>
      <Button type="button" onClick={reset} className="mt-8 h-primary w-full rounded-full text-row font-bold">
        Try again
      </Button>
    </main>
  );
}
