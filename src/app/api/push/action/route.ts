import { completeTodo, setTurnDone } from "@/app/(tabs)/todo-actions";
import { parseTarget, snoozeReminder } from "@/lib/push-writes";
import { getCurrentUser } from "@/lib/session";

// The buttons on a notification. The service worker can't call a Server Action,
// so it posts here with the person's own session cookie. It opens the app if
// this fails.
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return Response.json({ ok: false }, { status: 401 });
    const input = await request.json().catch(() => null);
    const target = parseTarget(input);
    if (!target) return Response.json({ ok: false }, { status: 400 });

    if (input.action === "snooze") {
      return Response.json({ ok: await snoozeReminder(user, target) });
    }
    if (input.action === "done" && target.kind !== "event") {
      const { ok } = await (target.kind === "task" ? completeTodo(target.id) : setTurnDone(target.id, target.date, true));
      return Response.json({ ok }, { status: ok ? 200 : 409 });
    }
    return Response.json({ ok: false }, { status: 400 });
  } catch (error) {
    console.error("[push] notification button failed", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
