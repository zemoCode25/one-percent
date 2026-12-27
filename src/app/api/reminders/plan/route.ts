import { createHash, timingSafeEqual } from "node:crypto";
import { canQueue } from "@/lib/queue";
import { deleteOldDeliveries, queueReminders } from "@/lib/reminder-plan";

const digest = (value: string) => createHash("sha256").update(value).digest();

// Vercel calls this once a day (vercel.json) with CRON_SECRET, to queue the next
// two days for everyone.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return Response.json({ error: "Not allowed" }, { status: 401 });
  }
  if (!canQueue()) return Response.json({ error: "The queue isn't set up here" }, { status: 503 });
  try {
    const queued = await queueReminders();
    await deleteOldDeliveries();
    return Response.json({ queued });
  } catch (error) {
    console.error("[reminders] daily plan failed", error);
    return Response.json({ error: "Planning failed" }, { status: 500 });
  }
}
