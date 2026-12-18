import type { ReactNode } from "react";

// Shared frame for a tab screen: top safe-area inset, the 24px gutter, the
// screen title (DESIGN.md §3 "Screen title") and an optional eyebrow above it.
export function Screen({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow?: string;
  children?: ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col px-gutter pt-[calc(env(safe-area-inset-top)+28px)]">
      <header className="mb-cards">
        {eyebrow && <p className="text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>}
        <h1 className="text-title">{title}</h1>
      </header>
      {children}
    </main>
  );
}
