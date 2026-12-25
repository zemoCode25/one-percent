ALTER TYPE "public"."event_repeat" ADD VALUE 'biweekly';--> statement-breakpoint
ALTER TYPE "public"."event_repeat" ADD VALUE 'monthly';--> statement-breakpoint
ALTER TYPE "public"."event_repeat" ADD VALUE 'yearly';--> statement-breakpoint
CREATE TABLE "todo_series" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "todo_series_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title" text NOT NULL,
	"notes" text,
	"category" text,
	"priority" "priority" DEFAULT 'medium' NOT NULL,
	"amount" numeric(10, 2),
	"first_date" date NOT NULL,
	"due_time" time,
	"start_time" time,
	"end_time" time,
	"repeat" "event_repeat" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "todo_series_repeat_ck" CHECK ("todo_series"."repeat" <> 'none'),
	CONSTRAINT "todo_series_times_ck" CHECK (("todo_series"."start_time" is null and "todo_series"."end_time" is null) or ("todo_series"."start_time" is not null and "todo_series"."end_time" is not null and "todo_series"."end_time" > "todo_series"."start_time" and ("todo_series"."due_time" is null or "todo_series"."due_time" >= "todo_series"."end_time")))
);
--> statement-breakpoint
ALTER TABLE "todos" ADD COLUMN "start_time" time;--> statement-breakpoint
ALTER TABLE "todos" ADD COLUMN "end_time" time;--> statement-breakpoint
ALTER TABLE "todos" ADD COLUMN "amount" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "todos" ADD COLUMN "series_id" integer;--> statement-breakpoint
ALTER TABLE "todos" ADD CONSTRAINT "todos_series_id_todo_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."todo_series"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "todos_series_due_date_uq" ON "todos" USING btree ("series_id","due_date");--> statement-breakpoint
ALTER TABLE "todos" ADD CONSTRAINT "todos_timeframe_ck" CHECK (("todos"."start_time" is null and "todos"."end_time" is null) or ("todos"."start_time" is not null and "todos"."end_time" is not null and "todos"."end_time" > "todos"."start_time" and ("todos"."due_time" is null or "todos"."due_time" >= "todos"."end_time")));--> statement-breakpoint
ALTER TABLE "todos" ADD CONSTRAINT "todos_timeframe_needs_date_ck" CHECK ("todos"."start_time" is null or "todos"."due_date" is not null);