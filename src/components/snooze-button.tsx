"use client";

import { AlarmClock } from "lucide-react";
import { useState, useTransition } from "react";
import { snoozeItem } from "@/app/(tabs)/push-actions";
import { Button } from "@/components/ui/button";
import type { ReminderTarget } from "@/lib/reminders";

/**
 * Snooze in a sheet opened from a notification (DESIGN.md §12). iPhones show no
 * buttons on the notification itself.
 */
export function SnoozeButton({ target, className }: { target: ReminderTarget; className?: string }) {
  const [until, setUntil] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  function snooze() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await snoozeItem(target);
        if (result.ok) setUntil(result.until);
        else setError(result.error);
      } catch {
        setError("No connection. It wasn't snoozed.");
      }
    });
  }

  return (
    <div className={className}>
      <Button
        type="button"
        variant="outline"
        onClick={snooze}
        disabled={busy || until !== null}
        className="h-12 w-full rounded-full bg-card text-[16px] font-bold"
      >
        <AlarmClock className="size-[18px]" strokeWidth={2.2} aria-hidden />
        <span aria-live="polite">{until ? `Snoozed until ${until}` : "Snooze 10 min"}</span>
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-meta text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
