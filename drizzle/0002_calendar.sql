CREATE TYPE "public"."event_color" AS ENUM('sage', 'stone', 'sand', 'mist');--> statement-breakpoint
CREATE TYPE "public"."event_repeat" AS ENUM('none', 'daily', 'weekly');--> statement-breakpoint
CREATE TABLE "events" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title" text NOT NULL,
	"notes" text,
	"date" date NOT NULL,
	"start_time" time,
	"end_time" time,
	"repeat" "event_repeat" DEFAULT 'none' NOT NULL,
	"color" "event_color" DEFAULT 'sage' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_times_ck" CHECK (("events"."start_time" is null and "events"."end_time" is null) or ("events"."start_time" is not null and "events"."end_time" is not null and "events"."end_time" > "events"."start_time"))
);
--> statement-breakpoint
ALTER TABLE "todos" ADD COLUMN "due_time" time;--> statement-breakpoint
CREATE INDEX "events_date_idx" ON "events" USING btree ("date");--> statement-breakpoint
CREATE INDEX "todos_due_date_idx" ON "todos" USING btree ("due_date");--> statement-breakpoint
ALTER TABLE "todos" ADD CONSTRAINT "todos_due_time_needs_date_ck" CHECK ("todos"."due_time" is null or "todos"."due_date" is not null);