ALTER TABLE "daily_activity" ALTER COLUMN "intensity" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "daily_activity" drop column "intensity";--> statement-breakpoint
ALTER TABLE "daily_activity" ADD COLUMN "intensity" smallint GENERATED ALWAYS AS (case
          when session_count > 0 and todos_completed >= 2 then 4
          when session_count > 0 or todos_completed >= 4 then 3
          when todos_completed >= 2 then 2
          when todos_completed >= 1 then 1
          else 0
        end) STORED NOT NULL;--> statement-breakpoint
-- Dropping the column dropped its CHECK; restore it (still declared in schema.ts).
ALTER TABLE "daily_activity" ADD CONSTRAINT "daily_activity_intensity_ck" CHECK ("daily_activity"."intensity" between 0 and 4);
