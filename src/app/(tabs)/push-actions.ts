"use server";

// Notification settings, and Snooze in the app. Same rules as todo-actions.ts.
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { formatMinutes } from "@/lib/calendar";
import { localMinutes } from "@/lib/day";
import { requireAuth } from "@/lib/session";
import { sendPush } from "@/lib/push";
import { parseSubscription, parseTarget, removeSubscription, saveSubscription, snoozeReminder } from "@/lib/push-writes";
import { queueAfterSave } from "@/lib/reminder-plan";
import { SNOOZE_MINUTES } from "@/lib/reminders";

export type PushResult = { ok: true } | { ok: false; error: string };

const SAVE_FAILED = "Couldn't save. Check your connection and try again.";

export async function subscribePush(input: unknown): Promise<PushResult> {
  const user = await requireAuth();
  const subscription = parseSubscription(input);
  if (!subscription) return { ok: false, error: "This browser's notification service isn't supported." };
  try {
    await saveSubscription(user, subscription);
    await queueAfterSave(user.id); // tonight's streak check, without waiting for the daily run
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

/** Switches one kind of automatic notification. What's queued checks this again before it's sent. */
export async function setAlert(alert: unknown, on: unknown): Promise<PushResult> {
  const user = await requireAuth();
  if ((alert !== "bills" && alert !== "streak") || typeof on !== "boolean") return { ok: false, error: SAVE_FAILED };
  try {
    await getDb()
      .update(users)
      .set({ [alert === "bills" ? "billAlerts" : "streakAlerts"]: on, updatedAt: new Date() })
      .where(eq(users.id, user.id));
  } catch (error) {
    console.error("[push] alert setting failed", error);
    return { ok: false, error: SAVE_FAILED };
  }
  if (on) await queueAfterSave(user.id);
  revalidatePath("/profile");
  return { ok: true };
}

export type SnoozeResult = { ok: true; until: string } | { ok: false; error: string };

/** The notification's Snooze button, for a sheet opened from it. */
export async function snoozeItem(input: unknown): Promise<SnoozeResult> {
  const user = await requireAuth();
  const target = parseTarget(input);
  try {
    if (!target || !(await snoozeReminder(user, target))) return { ok: false, error: "There's nothing left to remind you of." };
    const until = new Date(Date.now() + SNOOZE_MINUTES * 60_000);
    return { ok: true, until: formatMinutes(localMinutes(user.timeZone, until)) };
  } catch (error) {
    console.error("[push] snooze failed", error);
    return { ok: false, error: "Couldn't snooze it. Try again in a minute." };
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
