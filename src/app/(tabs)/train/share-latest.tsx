"use client";

import { Share } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { workoutPicture, type SharePicture } from "@/lib/share-picture";
import type { WeightUnit } from "@/lib/training";
import { loadLatestWorkout } from "./share-actions";
import { ShareSheet } from "./share-sheet";

/** Share, next to "Train again" once today's workout is done. */
export function ShareLatest({ unit, name }: { unit: WeightUnit; name: string | null }) {
  const [open, setOpen] = useState(false);
  const [picture, setPicture] = useState<SharePicture | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function show() {
    setPicture(null);
    setError(null);
    setOpen(true);
    try {
      const result = await loadLatestWorkout();
      if (result.ok) setPicture(workoutPicture(result.workout, unit));
      else setError(result.error);
    } catch {
      setError("Couldn't load the workout. Try again.");
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={show}
        className="h-primary min-w-0 flex-1 gap-2 rounded-full border-lime-line bg-lime-tint px-3 text-row font-bold text-green"
      >
        <Share className="size-[18px]" strokeWidth={2} aria-hidden />
        Share
      </Button>
      <ShareSheet open={open} onOpenChange={setOpen} title="Share workout" picture={picture} name={name} error={error} />
    </>
  );
}
