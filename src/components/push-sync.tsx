"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent } from "react";
import { readPushState, syncPush, usePushState, workoutTimerOn } from "@/lib/push-client";
import type { WorkerMessage } from "@/lib/push-message";
import { syncRest } from "@/lib/rest-sync";
import { currentRest } from "@/lib/rest-timer";
import type { ActiveSessionSummary } from "@/lib/workout";
import { hideWorkout, showWorkout } from "@/lib/workout-notification";

// Keeps notifications working from every tab: this phone's address, the rest
// alert, the workout notification while the app is in the background, and what
// a tapped notification asks of the open app.
export function PushSync({ userId, session }: { userId: string; session: ActiveSessionSummary | null }) {
  const router = useRouter();
  const state = usePushState();

  useEffect(() => void syncPush(userId).catch(() => {}), [userId]);
  useEffect(syncRest, []);

  const onVisibility = useEffectEvent(() => {
    if (document.visibilityState === "visible") {
      hideWorkout().catch(() => {});
      readPushState().catch(() => {});
    } else if (session && state === "on" && workoutTimerOn()) {
      showWorkout(session, currentRest()).catch(() => {});
    }
  });
  const onMessage = useEffectEvent((event: MessageEvent<WorkerMessage>) => {
    if (event.data?.type === "op-refresh") router.refresh();
    if (event.data?.type === "op-open") {
      event.ports[0]?.postMessage("ok");
      router.push(event.data.url);
    }
  });

  useEffect(() => {
    const visibility = () => onVisibility();
    const message = (event: MessageEvent) => onMessage(event);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    navigator.serviceWorker?.addEventListener("message", message);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      navigator.serviceWorker?.removeEventListener("message", message);
    };
  }, []);
  return null;
}
