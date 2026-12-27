"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent } from "react";
import { readPushState, syncPush, usePushState, workoutTimerOn } from "@/lib/push-client";
import type { WorkerMessage } from "@/lib/push-message";
import { syncRest } from "@/lib/rest-sync";
import { currentRest, onRestChange } from "@/lib/rest-timer";
import type { ActiveSessionSummary } from "@/lib/workout";
import { sendWorkout, workoutToShow } from "@/lib/workout-notification";

/** The service worker may count for five minutes per message; rests can be longer. */
const KEEP_MS = 60_000;

// Keeps notifications working from every tab: this phone's address, the rest
// alert, the workout notification, and what a tapped notification asks of the
// open app.
export function PushSync({ userId, session }: { userId: string; session: ActiveSessionSummary | null }) {
  const router = useRouter();
  const state = usePushState();

  useEffect(() => void syncPush(userId).catch(() => {}), [userId]);
  useEffect(syncRest, []);

  const updateWorkout = useEffectEvent((keep = false) => {
    const hidden = document.visibilityState === "hidden";
    const shown = state === "on" && workoutTimerOn() ? workoutToShow(session, currentRest(), Date.now(), hidden) : null;
    if (!keep || shown?.restEndsAt) sendWorkout(shown, keep).catch(() => {});
  });
  const onVisibility = useEffectEvent(() => {
    updateWorkout();
    if (document.visibilityState === "visible") readPushState().catch(() => {});
  });
  const onMessage = useEffectEvent((event: MessageEvent<WorkerMessage>) => {
    if (event.data?.type === "op-refresh") router.refresh();
    if (event.data?.type === "op-open") {
      event.ports[0]?.postMessage("ok");
      router.push(event.data.url);
    }
  });

  // Also when the workout starts or ends, or notifications are turned on or off.
  const sessionId = session?.id;
  useEffect(() => updateWorkout(), [sessionId, state]);
  useEffect(() => {
    // Away from the app, a rest only goes by expiring: leave "Rest done" up.
    const stop = onRestChange(() => {
      if (document.visibilityState === "visible") updateWorkout();
    });
    const keep = setInterval(() => updateWorkout(true), KEEP_MS);
    return () => {
      stop();
      clearInterval(keep);
    };
  }, []);

  useEffect(() => {
    const visibility = () => onVisibility();
    const message = (event: MessageEvent) => onMessage(event);
    document.addEventListener("visibilitychange", visibility);
    navigator.serviceWorker?.addEventListener("message", message);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      navigator.serviceWorker?.removeEventListener("message", message);
    };
  }, []);
  return null;
}
