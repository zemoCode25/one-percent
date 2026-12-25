import { Check } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { allowedEmails } from "@/lib/user";
import { GoogleButton } from "./google-button";
import { safeNext } from "./safe-next";

export const metadata: Metadata = { title: "Sign in" };

// Sign in (DESIGN.md §16). Outside the (tabs) group, so no tab bar.
// src/proxy.ts lets this path through and sends signed-out visitors here.
// Better Auth adds ?error= when Google sign-in doesn't work out.
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  const target = safeNext(next);
  if (await getCurrentUser()) redirect(target);

  return (
    <main className="flex flex-1 flex-col justify-between gap-8 px-gutter pt-[calc(env(safe-area-inset-top)+32px)] pb-[calc(env(safe-area-inset-bottom)+32px)]">
      <header className="my-auto">
        <div className="flex items-center gap-3">
          <span className="grid size-12 flex-none place-items-center rounded-field bg-green text-lime">
            <Check className="size-[26px]" strokeWidth={3} aria-hidden />
          </span>
          <h1 className="text-title">onepercent</h1>
        </div>
        <p className="mt-4 text-[17px] leading-[1.45] font-medium text-muted-foreground">
          Tasks, calendar and training in one place.
        </p>
      </header>
      <div>
        <GoogleButton next={target} error={error === undefined ? null : error === "not_invited" ? "not-invited" : "failed"} />
        {allowedEmails().length > 0 && (
          <p className="mt-4 text-center text-[14px] font-medium text-muted-foreground">Invite only for now.</p>
        )}
      </div>
    </main>
  );
}
