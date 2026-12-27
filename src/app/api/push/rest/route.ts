import { setRestAlert } from "@/lib/push-writes";
import { getCurrentUser } from "@/lib/session";

// When this phone's rest ends, or null when it's skipped. A route and not a
// Server Action, so it can finish after the screen is locked (fetch keepalive).
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return Response.json({ ok: false }, { status: 401 });
    const input = await request.json().catch(() => null);
    if (!input || typeof input !== "object") return Response.json({ ok: false }, { status: 400 });
    return Response.json({ ok: await setRestAlert(user, input) });
  } catch (error) {
    console.error("[push] rest alert failed", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
