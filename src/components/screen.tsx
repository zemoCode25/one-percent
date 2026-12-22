import type { ReactNode } from "react";

// Shared frame for a tab screen: top safe-area inset, the 24px gutter, the
// screen title (DESIGN.md §3 "Screen title"), an optional eyebrow above it and
// an optional action beside it (Train's gear).
export function Screen({
  title,
  eyebrow,
  action,
  children,
}: {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col px-gutter pt-[calc(env(safe-area-inset-top)+20px)]">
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
