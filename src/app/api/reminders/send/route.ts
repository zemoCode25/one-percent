import { isFromQueue, parseJob } from "@/lib/queue";
import { sendReminder, sendRestDone } from "@/lib/reminder-send";

// QStash calls this when a reminder or rest is due. It has no session: the
// signature is its proof (src/proxy.ts lets it through). An error makes QStash
// try again.
export async function POST(request: Request) {
  const body = await request.text();
  if (!(await isFromQueue(request.headers.get("upstash-signature"), body))) {
    return Response.json({ error: "Not from the queue" }, { status: 401 });
  }
  const job = parseJob(body);
  if (!job) return Response.json({ sent: false });
  try {
    const sent = job.type === "reminder" ? await sendReminder(job.id) : await sendRestDone(job.userId, job.endsAt);
    return Response.json({ sent });
  } catch (error) {
    console.error(`[reminders] sending ${job.type} failed`, error);
    return Response.json({ error: "Sending failed" }, { status: 500 });
  }
}
