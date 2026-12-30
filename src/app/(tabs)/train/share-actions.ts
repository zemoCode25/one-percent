"use server";

import { getLatestWorkout } from "@/lib/progress-reads";
import type { WorkoutHistoryItem } from "@/lib/progress";
import { requireAuth } from "@/lib/session";

export type LatestWorkoutResult = { ok: true; workout: WorkoutHistoryItem } | { ok: false; error: string };

/**
 * The signed-in user's last finished workout, for Share on Train. Asked for on
 * the tap: finding its records reads every set, which Train shouldn't wait for.
 */
export async function loadLatestWorkout(): Promise<LatestWorkoutResult> {
  const user = await requireAuth();
  try {
    const workout = await getLatestWorkout(user);
    return workout ? { ok: true, workout } : { ok: false, error: "No finished workout yet." };
  } catch (error) {
    console.error("[share] loadLatestWorkout failed", error);
    return { ok: false, error: "Couldn't load the workout. Try again." };
  }
}
