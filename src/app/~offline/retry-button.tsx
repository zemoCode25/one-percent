"use client";

import { Button } from "@/components/ui/button";

export function RetryButton() {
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
