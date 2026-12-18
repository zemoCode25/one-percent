import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/session";
import { LoginForm } from "./login-form";
import { safeNext } from "./safe-next";

export const metadata: Metadata = { title: "Sign in" };

// The password gate's sign-in page. Outside the (tabs) group, so no tab bar.
// src/proxy.ts lets this path through and sends everything else here.
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const target = safeNext(next);
  if (await isAuthenticated()) redirect(target);

  return (
    <main className="flex flex-1 flex-col justify-center px-gutter pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+48px)]">
      <header className="mb-8">
        <h1 className="text-title">onepercent</h1>
        <p className="mt-2 text-meta text-muted-foreground">Enter your password to continue.</p>
      </header>
      <LoginForm next={target} />
    </main>
  );
}
