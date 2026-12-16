// The app's database client. Server-only: importing this from a Client
// Component fails the build instead of leaking DATABASE_URL to the browser.
import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (see .env.development.local)");

// neon-http: one HTTP request per query, suited to serverless. It has no
// interactive transactions; use db.batch([...]) for writes that must succeed
// or fail together (e.g. completing a todo + updating daily_activity).
export const db = drizzle({ client: neon(url), schema, casing: "snake_case" });
