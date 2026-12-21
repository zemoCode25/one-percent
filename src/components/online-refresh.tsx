"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// When the connection comes back, refetch the server data in place.
// router.refresh() keeps client state (an open sheet, half-typed edits),
// unlike a full reload, which is what Serwist's reloadOnOnline would do
// and why it is turned off in the root layout.
export function OnlineRefresh() {
  const router = useRouter();
  useEffect(() => {
    const onOnline = () => router.refresh();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [router]);
  return null;
}
