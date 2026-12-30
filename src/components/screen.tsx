import { CalendarDays, ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

// Shared frame for a tab screen: top safe-area inset, the 24px gutter, the
// screen title (DESIGN.md §3 "Screen title"), an optional eyebrow above it,
// an optional action beside it (Train's gear, Today's photo), and an optional back link for
// the pages opened from a tab (Task progress, Training progress, Workout records, Profile).
export function Screen({
  title,
  eyebrow,
  eyebrowHref,
  action,
  back,
  children,
}: {
  title: string;
  /** The loading screens pass a placeholder block. */
  eyebrow?: ReactNode;
  /** Makes the eyebrow a link (Today's date opens the calendar). */
  eyebrowHref?: "/calendar";
  action?: ReactNode;
  back?: { href: "/" | "/train" | "/train/progress"; label: string };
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
      <header className="mb-4 flex items-center justify-between gap-4">
        <div>
          {eyebrow &&
            (eyebrowHref ? (
              <Link
                href={eyebrowHref}
                aria-label={`${eyebrow}. Open the calendar`}
                className="relative mb-1 inline-flex items-center gap-1.5 text-eyebrow text-muted-foreground uppercase after:absolute after:-inset-x-2 after:-inset-y-3.5"
              >
                <CalendarDays className="size-3.5" strokeWidth={2.1} aria-hidden />
                {eyebrow}
              </Link>
            ) : (
              <div className="mb-1 text-eyebrow text-muted-foreground uppercase">{eyebrow}</div>
            ))}
          <h1 className="text-title">{title}</h1>
        </div>
        {action}
      </header>
      {children}
    </main>
  );
}
