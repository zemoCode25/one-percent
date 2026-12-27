// Applies pending migrations (`npm run db:migrate`, and the production deploy
// through scripts/predeploy.ts). Safe to run again: every step does nothing
// when it's already done.
//
// Accounts (Phase 10) can't be one plain `drizzle-kit migrate`: 0005 makes
// user_id required, so rows from before there were accounts need an owner
// first. It runs in three steps:
//   1. migrate through 0004_accounts (adds optional user_id columns)
//   2. create the OWNER_EMAIL account and give it every row without an owner
//   3. migrate the rest
import { loadEnvConfig } from "@next/env";
import { neon } from "@neondatabase/serverless";
import { count, eq, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import { boolean, pgTable, text } from "drizzle-orm/pg-core";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import * as schema from "../src/db/schema";
import { ownerEmail } from "../src/lib/user";

const LAST_BEFORE_BACKFILL = "0004_accounts";
// `users` as step 2 finds it. An insert names every column of its table, so
// src/db/schema.ts would name ones that later migrations add.
const usersThen = pgTable("users", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull(),
});
const OWNED = {
  exercises: schema.exercises,
  program_exercises: schema.programExercises,
  workout_schedule: schema.workoutSchedule,
  workout_sessions: schema.workoutSessions,
  todo_series: schema.todoSeries,
  todos: schema.todos,
  events: schema.events,
  goals: schema.goals,
  daily_activity: schema.dailyActivity,
};

loadEnvConfig(process.cwd(), true);
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL_UNPOOLED / DATABASE_URL is not set");
const db = drizzle({ client: neon(url), schema, casing: "snake_case" });

function migrate(dir: string): void {
  const result = spawnSync(process.execPath, [path.join("node_modules", "drizzle-kit/bin.cjs"), "migrate"], {
    stdio: "inherit",
    env: { ...process.env, MIGRATIONS_DIR: dir },
  });
  if (result.status !== 0) throw new Error(`drizzle-kit migrate failed (exit ${result.status ?? "signal"})`);
}

/** The migrations up to and including `lastTag`, as a folder drizzle-kit can run. */
function migrateThrough(lastTag: string): void {
  const journal = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8"));
  const last = journal.entries.findIndex((e: { tag: string }) => e.tag === lastTag);
  if (last < 0) throw new Error(`No migration called ${lastTag}`);
  const entries = journal.entries.slice(0, last + 1);
  mkdirSync("node_modules/.cache", { recursive: true });
  const dir = mkdtempSync("node_modules/.cache/migrations-");
  try {
    mkdirSync(path.join(dir, "meta"));
    writeFileSync(path.join(dir, "meta/_journal.json"), JSON.stringify({ ...journal, entries }));
    for (const { tag } of entries) cpSync(`drizzle/${tag}.sql`, path.join(dir, `${tag}.sql`));
    migrate(dir.replaceAll("\\", "/"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function backfill(): Promise<void> {
  const email = ownerEmail();
  await db
    .insert(usersThen)
    // The address comes from the server's own settings, so it counts as verified.
    .values({ id: crypto.randomUUID(), name: email.split("@")[0], email, emailVerified: true })
    .onConflictDoNothing({ target: usersThen.email });
  const [owner] = await db.select({ id: usersThen.id }).from(usersThen).where(eq(usersThen.email, email));

  for (const [name, table] of Object.entries(OWNED)) {
    const [{ n }] = await db.select({ n: count() }).from(table).where(isNull(table.userId));
    if (n === 0) continue;
    await db.update(table).set({ userId: owner.id }).where(isNull(table.userId));
    const [{ left }] = await db.select({ left: count() }).from(table).where(isNull(table.userId));
    if (left > 0) throw new Error(`${name}: ${left} rows still have no owner`);
    console.log(`[accounts] ${name.padEnd(18)} ${n} rows now belong to the owner`);
  }
}

async function main() {
  migrateThrough(LAST_BEFORE_BACKFILL);
  await backfill();
  migrate("./drizzle");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
