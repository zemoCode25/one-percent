// Tells the server when this phone's rest ends, so "Rest done" arrives with the
// screen locked. Only while notifications are on. Client only.
import { pushEndpoint } from "./push-client";
import { currentRest, onRestChange } from "./rest-timer";

/** Taps on ±15 come in bursts. */
const SETTLE_MS = 600;

// The end the server knows; undefined after a page load, when it might know one.
let known: number | null | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

function send() {
  clearTimeout(timer);
  timer = undefined;
  const endpoint = pushEndpoint();
  const rest = currentRest();
  const endsAt = rest && rest.endsAt > Date.now() ? rest.endsAt : null;
  // An alert that already went out needs no cancelling.
  const nothingToCancel = known === null || (known !== undefined && known <= Date.now());
  if (!endpoint || endsAt === known || (endsAt === null && nothingToCancel)) return;
  known = endsAt;
  fetch("/api/push/rest", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ endpoint, sessionId: rest?.sessionId, endsAt }),
    keepalive: true, // the phone is often locked right after logging a set
  }).catch(() => {
    known = undefined;
  });
}

/** Starts watching the rest timer. Returns how to stop. */
export function syncRest(): () => void {
  const stop = onRestChange(() => {
    clearTimeout(timer);
    timer = setTimeout(send, SETTLE_MS);
  });
  const onHide = () => {
    if (document.visibilityState === "hidden" && timer !== undefined) send();
  };
  document.addEventListener("visibilitychange", onHide);
  return () => {
    stop();
    document.removeEventListener("visibilitychange", onHide);
  };
}
