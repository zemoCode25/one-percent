"use server";

// Turning notifications on and off for a phone. Same rules as todo-actions.ts.
import { requireAuth } from "@/lib/session";
import { sendPush } from "@/lib/push";
import { parseSubscription, removeSubscription, saveSubscription } from "@/lib/push-writes";

export type PushResult = { ok: true } | { ok: false; error: string };

const SAVE_FAILED = "Couldn't save. Check your connection and try again.";

export async function subscribePush(input: unknown): Promise<PushResult> {
  const user = await requireAuth();
  const subscription = parseSubscription(input);
  if (!subscription) return { ok: false, error: "This browser's notification service isn't supported." };
  try {
    await saveSubscription(user, subscription);
    return { ok: true };
  } catch (error) {
    console.error("[push] subscribe failed", error);
    return { ok: false, error: SAVE_FAILED };
  }
}

export async function unsubscribePush(endpoint: string): Promise<PushResult> {
  const user = await requireAuth();
  if (typeof endpoint !== "string") return { ok: false, error: SAVE_FAILED };
  try {
    await removeSubscription(user, endpoint);
    return { ok: true };
  } catch (error) {
    console.error("[push] unsubscribe failed", error);
    return { ok: false, error: SAVE_FAILED };
  }
}

export async function sendTestPush(): Promise<PushResult> {
  const user = await requireAuth();
  try {
    const sent = await sendPush(
      user.id,
      { title: "Notifications are on", body: "Reminders will look like this.", tag: "test", url: "/profile" },
      { ttlSeconds: 60 },
    );
    return sent > 0 ? { ok: true } : { ok: false, error: "No phone took it. Turn notifications off and on again." };
  } catch (error) {
    console.error("[push] test failed", error);
    return { ok: false, error: "Couldn't send it. Try again in a minute." };
  }
}
