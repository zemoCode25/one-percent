ALTER TABLE "exercises" DROP CONSTRAINT "exercises_slug_unique";--> statement-breakpoint
DROP INDEX "events_date_idx";--> statement-breakpoint
DROP INDEX "program_exercises_split_exercise_uq";--> statement-breakpoint
DROP INDEX "todos_completed_at_idx";--> statement-breakpoint
DROP INDEX "todos_due_date_idx";--> statement-breakpoint
DROP INDEX "workout_sessions_one_planned_per_day_uq";--> statement-breakpoint
DROP INDEX "workout_sessions_date_idx";--> statement-breakpoint
ALTER TABLE "daily_activity" DROP CONSTRAINT "daily_activity_pkey";--> statement-breakpoint
ALTER TABLE "daily_activity" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "exercises" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "goals" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "program_exercises" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "todo_series" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "todos" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "workout_schedule" DROP CONSTRAINT "workout_schedule_pkey";--> statement-breakpoint
ALTER TABLE "workout_schedule" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "workout_sessions" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "daily_activity" ADD CONSTRAINT "daily_activity_user_id_date_pk" PRIMARY KEY("user_id","date");--> statement-breakpoint
ALTER TABLE "workout_schedule" ADD CONSTRAINT "workout_schedule_user_id_day_of_week_pk" PRIMARY KEY("user_id","day_of_week");--> statement-breakpoint
CREATE INDEX "events_user_date_idx" ON "events" USING btree ("user_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "exercises_user_slug_uq" ON "exercises" USING btree ("user_id","slug");--> statement-breakpoint
CREATE INDEX "goals_user_idx" ON "goals" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "program_exercises_user_split_exercise_uq" ON "program_exercises" USING btree ("user_id","split","exercise_id");--> statement-breakpoint
CREATE INDEX "todo_series_user_idx" ON "todo_series" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "todos_user_completed_at_idx" ON "todos" USING btree ("user_id","completed_at");--> statement-breakpoint
CREATE INDEX "todos_user_due_date_idx" ON "todos" USING btree ("user_id","due_date");--> statement-breakpoint
CREATE UNIQUE INDEX "workout_sessions_user_one_planned_per_day_uq" ON "workout_sessions" USING btree ("user_id","date") WHERE "workout_sessions"."status" = 'planned';--> statement-breakpoint
CREATE INDEX "workout_sessions_user_date_idx" ON "workout_sessions" USING btree ("user_id","date");