"use client";

import { useOffline } from "next/offline";

/**
 * Says once that a screen is loading; the blocks are hidden from screen readers.
 * Without a connection it says so on screen too: Next keeps trying, and the
 * screen opens by itself once it's back.
 */
export function LoadingLabel({ children }: { children: string }) {
  const offline = useOffline();
  return (
    <div role="status">
      <span className="sr-only">{children}</span>
      {offline && (
        <p className="fixed inset-x-4 bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+12px)] z-20 rounded-card border border-hair bg-card px-5 py-3.5 text-center text-[14px] font-semibold text-muted-foreground group-data-session/tabs:bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+78px)]">
          You&rsquo;re offline. This opens once you&rsquo;re connected.
        </p>
      )}
    </div>
  );
}
