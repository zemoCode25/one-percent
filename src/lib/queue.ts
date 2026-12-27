// Asks QStash to call the app back at a set time (Q13). Server-only.
import "server-only";
import { Client, Receiver } from "@upstash/qstash";

const SEND_PATH = "/api/reminders/send";

/** What QStash carries. Only ids: everything is looked up again when it arrives. */
export type QueuedJob = { type: "reminder"; id: number } | { type: "rest"; userId: string; endsAt: number };
export type Enqueue = (jobs: { job: QueuedJob; at: Date }[]) => Promise<void>;

/**
 * Production only. Previews share production's database, so one of them queueing
 * a reminder would mark it as queued without the real app sending it.
 */
export function canQueue(): boolean {
  return process.env.VERCEL_ENV === "production" && Boolean(process.env.QSTASH_TOKEN) && Boolean(process.env.BETTER_AUTH_URL);
}

const sendUrl = () => new URL(SEND_PATH, process.env.BETTER_AUTH_URL).href;

export const enqueue: Enqueue = async (jobs) => {
  if (jobs.length === 0) return;
  if (!canQueue()) throw new Error("The queue isn't set up here");
  const url = sendUrl();
  // Someone is waiting for their save, so it doesn't keep trying for long.
  const client = new Client({
    token: process.env.QSTASH_TOKEN,
    baseUrl: process.env.QSTASH_URL || undefined,
    retry: { retries: 1, backoff: () => 300 },
  });
  const results = await client.batchJSON(
    jobs.map(({ job, at }) => ({ url, body: job, notBefore: Math.floor(at.getTime() / 1000), retries: 3 })),
  );
  const refused = results.find((r) => "error" in r && r.error);
  if (refused) throw new Error(`QStash refused a message: ${JSON.stringify(refused)}`);
};

/** Whether a request really came from QStash, for this address. */
export async function isFromQueue(signature: string | null, body: string): Promise<boolean> {
  const currentSigningKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
  const nextSigningKey = process.env.QSTASH_NEXT_SIGNING_KEY;
  if (!signature || !currentSigningKey || !nextSigningKey || !process.env.BETTER_AUTH_URL) return false;
  try {
    return await new Receiver({ currentSigningKey, nextSigningKey }).verify({ signature, body, url: sendUrl() });
  } catch {
    return false;
  }
}

export function parseJob(body: string): QueuedJob | null {
  try {
    const job = JSON.parse(body) as Record<string, unknown>;
    if (job?.type === "reminder" && Number.isSafeInteger(job.id)) return { type: "reminder", id: job.id as number };
    if (job?.type === "rest" && typeof job.userId === "string" && Number.isSafeInteger(job.endsAt)) {
      return { type: "rest", userId: job.userId, endsAt: job.endsAt as number };
    }
  } catch {
    // Not JSON: not ours.
  }
  return null;
}
