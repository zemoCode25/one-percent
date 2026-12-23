import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

// Shared frame for a tab screen: top safe-area inset, the 24px gutter, the
// screen title (DESIGN.md §3 "Screen title"), an optional eyebrow above it,
// an optional action beside it (Train's gear), and an optional back link for
// the pages opened from a tab (Task progress, Training progress).
export function Screen({
  title,
  eyebrow,
  action,
  back,
  children,
}: {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
  back?: { href: "/" | "/train"; label: string };
  children?: ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col px-gutter pt-[calc(env(safe-area-inset-top)+20px)]">
      {back && (
        <Link
          href={back.href}
          className="-mt-2 -ml-2 inline-flex h-11 items-center gap-0.5 self-start px-2 text-[16px] font-bold text-green-soft"
        >
          <ChevronLeft className="size-5" strokeWidth={2.4} aria-hidden />
          {back.label}
        </Link>
      )}
      <header className="mb-4 flex items-end justify-between gap-4">
        <div>
          {eyebrow && <p className="mb-1 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>}
          <h1 className="text-title">{title}</h1>
        </div>
        {action}
      </header>
      {children}
    </main>
  );
}
