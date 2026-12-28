"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { signInWithGoogle, type SignInState } from "./actions";

const FAILED = (
  <>
    <b className="font-bold">Sign-in didn&rsquo;t finish.</b> Check your connection and try again.
  </>
);

// One button for signing up and signing in (DESIGN.md §16). White with
// Google's own logo (or dark, in dark mode) rather than the accent, to follow
// Google's branding rules.
export function GoogleButton({ next, error }: { next: string; error: "not-invited" | "failed" | null }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(async (prev, form) => {
    form.set("timeZone", Intl.DateTimeFormat().resolvedOptions().timeZone);
    try {
      return await signInWithGoogle(prev, form);
    } catch (e) {
      // A redirect to Google is also a throw, and must get through.
      if (typeof e === "object" && e !== null && "digest" in e) throw e;
      return { failed: true };
    }
  }, undefined);

  // Coming back from Google with the back button can restore this page as it
  // was left, stuck on "Opening Google…".
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const message = pending ? null : state?.failed || error === "failed" ? (
    FAILED
  ) : error === "not-invited" ? (
    <>
      <b className="font-bold">That Google account isn&rsquo;t invited yet.</b> Try another one, or ask the owner to add
      you.
    </>
  ) : null;

  return (
    <form action={action}>
      <input type="hidden" name="next" value={next} />
      {message && (
        <p role="alert" className="mb-4 rounded-field bg-danger-tint px-4 py-3 text-[14px] leading-normal font-medium text-destructive">
          {message}
        </p>
      )}
      <Button
        type="submit"
        variant="outline"
        disabled={pending}
        aria-busy={pending}
        className="h-primary w-full gap-2.5 rounded-full border-ring-border bg-card text-row font-bold disabled:text-muted-foreground disabled:opacity-100"
      >
        {pending ? (
          "Opening Google…"
        ) : (
          <>
            <GoogleLogo />
            {error === "not-invited" ? "Use another account" : "Continue with Google"}
          </>
        )}
      </Button>
    </form>
  );
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="size-5">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>
  );
}
