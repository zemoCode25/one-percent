import { IS_STAGING } from "@/lib/app-env";

// A small pill at the top of every screen saying which data you're looking
// at, so the laptop, staging and preview builds can't be mistaken for the live app.
//
// VERCEL_ENV is set by Vercel ("production" | "preview") and missing on the
// laptop, where the app always uses the Neon dev branch
// (.env.development.local). Previews share production's database, so they
// say so. Staging has its own database. The live site shows nothing.
export function EnvBadge() {
  const env = process.env.VERCEL_ENV;
  if (env === "production" && !IS_STAGING) return null;
  const label = IS_STAGING ? "Staging" : env === "preview" ? "Preview · live data" : "Dev data";
  return (
    <div
      role="note"
      aria-label={`Environment: ${label}`}
      className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+6px)] z-[60] flex justify-center"
    >
      <span className="rounded-full bg-green px-2.5 py-[3px] text-[10px] leading-none font-bold tracking-[0.09em] text-lime uppercase">
        {label}
      </span>
    </div>
  );
}
