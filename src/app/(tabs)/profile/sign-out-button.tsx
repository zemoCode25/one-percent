"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { forgetPush } from "@/lib/push-client";

/** Saved pages belong to whoever was signed in. The app's own files can stay. */
async function clearSavedPages() {
  if (!("caches" in window)) return;
  const keys = await caches.keys();
  await Promise.all(keys.filter((key) => !key.includes("precache")).map((key) => caches.delete(key)));
}

export function SignOutButton() {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  async function signOut() {
    setState("busy");
    try {
      const response = await fetch("/api/auth/sign-out", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      if (!response.ok) throw new Error(`Sign out: ${response.status}`);
    } catch {
      setState("failed");
      return;
    }
    // The next person on this phone shouldn't get their reminders.
    await forgetPush().catch(() => {});
    await clearSavedPages().catch(() => {});
    // A full page load, so nothing of this account stays in memory either.
    window.location.replace("/login");
  }

  return (
    <div className="mt-5">
      {state === "failed" && (
        <p role="alert" className="mb-3 text-meta text-destructive">
          Couldn&rsquo;t sign out. Check your connection and try again.
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        onClick={signOut}
        disabled={state === "busy"}
        className="h-primary w-full rounded-full bg-card text-row font-bold"
      >
        {state === "busy" ? "Signing out…" : "Sign out"}
      </Button>
    </div>
  );
}
