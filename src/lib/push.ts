// Sends notifications to a person's devices. Server-only.
import "server-only";
import { and, eq } from "drizzle-orm";
import { sendNotification, WebPushError } from "web-push";
import { getDb } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import type { PushMessage } from "./push-message";

export type Send = (
  userId: string,
  message: PushMessage,
  options: { ttlSeconds: number; subscriptionId?: number },
) => Promise<number>;

function vapidDetails() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const appUrl = process.env.BETTER_AUTH_URL;
  if (!publicKey || !privateKey || !appUrl) {
    throw new Error("NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and BETTER_AUTH_URL are needed to send notifications");
  }
  // Tells the push service who is sending. It has to be https, which localhost isn't.
  const subject = appUrl.startsWith("https://") ? appUrl : "https://example.com";
  return { publicKey, privateKey, subject };
}

/**
 * Sends to every device (or just one) and returns how many took it. A device
 * that is gone is forgotten. Throws only if none took it and trying again
 * might help, so a retry doesn't buzz a phone that already got it.
 */
export const sendPush: Send = async (userId, message, { ttlSeconds, subscriptionId }) => {
  const db = getDb();
  const devices = await db
    .select()
    .from(pushSubscriptions)
    .where(
      and(
        eq(pushSubscriptions.userId, userId),
        subscriptionId === undefined ? undefined : eq(pushSubscriptions.id, subscriptionId),
      ),
    );
  if (devices.length === 0) return 0;

  const options = { vapidDetails: vapidDetails(), TTL: ttlSeconds, urgency: "high" as const, timeout: 10_000 };
  let sent = 0;
  let failure: unknown;
  await Promise.all(
    devices.map(async ({ id, endpoint, p256dh, auth }) => {
      try {
        await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(message), options);
        sent++;
      } catch (error) {
        const status = error instanceof WebPushError ? error.statusCode : null;
        if (status === 404 || status === 410) {
          await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, id));
        } else {
          failure = error;
          console.error(`[push] sending to device ${id} failed`, status ?? error);
        }
      }
    }),
  );
  if (sent === 0 && failure) throw failure;
  return sent;
};
