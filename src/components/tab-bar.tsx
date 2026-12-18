"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartLine, Dumbbell, SquareCheckBig, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Three tabs per CLAUDE.md. A Calendar tab (DESIGN.md) waits on Q5/Q6:
// adding it is one more entry here.
const TABS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Today", icon: SquareCheckBig },
  { href: "/train", label: "Train", icon: Dumbbell },
  { href: "/progress", label: "Progress", icon: ChartLine },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

// DESIGN.md: white bar, hairline top border, 100px tall including the iOS
// home-indicator area (70px of bar + env(safe-area-inset-bottom)). Inactive
// tabs muted-2, the active tab deep green (lime is for state, not nav).
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-hair bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid h-tabbar grid-cols-3 px-3.5 pt-3.5">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-[5px] text-[13px] font-semibold transition-colors",
                  active ? "text-green" : "text-muted-2",
                )}
              >
                <Icon aria-hidden className="size-[26px]" strokeWidth={1.9} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
