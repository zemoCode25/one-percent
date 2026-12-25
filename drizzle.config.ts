import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// Load env files with Next's own rules. `true` = development mode, so
// .env.development.local is read (that's where `vercel env pull` wrote them).
loadEnvConfig(process.cwd(), true);

// Migrations use the direct (unpooled) connection; the app uses the pooled one.
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL_UNPOOLED / DATABASE_URL is not set");

export default defineConfig({
  schema: "./src/db/schema.ts",
  // scripts/migrate-accounts.ts sets this to stop part-way for its backfill.
  out: process.env.MIGRATIONS_DIR ?? "./drizzle",
  dialect: "postgresql",
  casing: "snake_case",
  dbCredentials: { url },
  strict: true,
  verbose: true,
});
