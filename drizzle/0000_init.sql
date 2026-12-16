CREATE TYPE "public"."distance_unit" AS ENUM('steps', 'cm');--> statement-breakpoint
CREATE TYPE "public"."goal_period" AS ENUM('week', 'month');--> statement-breakpoint
CREATE TYPE "public"."goal_type" AS ENUM('todos_completed', 'workout_sessions');--> statement-breakpoint
CREATE TYPE "public"."priority" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TYPE "public"."section" AS ENUM('push', 'pull');--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('planned', 'active', 'done');--> statement-breakpoint
CREATE TYPE "public"."side" AS ENUM('left', 'right');--> statement-breakpoint
CREATE TYPE "public"."split" AS ENUM('upper', 'lower');--> statement-breakpoint
CREATE TABLE "daily_activity" (
	"date" date PRIMARY KEY NOT NULL,
	"todos_completed" smallint DEFAULT 0 NOT NULL,
	"sets_logged" smallint DEFAULT 0 NOT NULL,
	"session_count" smallint DEFAULT 0 NOT NULL,
	"intensity" smallint DEFAULT 0 NOT NULL,
	"is_rest_day" boolean DEFAULT false NOT NULL,
	"scheduled_split" "split",
	CONSTRAINT "daily_activity_intensity_ck" CHECK ("daily_activity"."intensity" between 0 and 4)
);
--> statement-breakpoint
CREATE TABLE "exercises" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "exercises_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"group" "split" NOT NULL,
	"section" "section",
	"parent_id" integer,
	"tracks_weight" boolean DEFAULT true NOT NULL,
	"tracks_distance" boolean DEFAULT false NOT NULL,
	"tracks_feeling" boolean DEFAULT false NOT NULL,
	"is_unilateral" boolean DEFAULT false NOT NULL,
	"distance_unit" "distance_unit",
	"default_rest_seconds" integer DEFAULT 120 NOT NULL,
	"target_sets" smallint NOT NULL,
	"target_reps" smallint NOT NULL,
	"target_weight_kg" numeric(6, 2) NOT NULL,
	"weight_step_kg" numeric(5, 2) DEFAULT 2.5 NOT NULL,
	"sort_order" smallint NOT NULL,
	CONSTRAINT "exercises_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "goals" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "goals_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"type" "goal_type" NOT NULL,
	"period" "goal_period" NOT NULL,
	"target" smallint NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "program_exercises" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "program_exercises_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"split" "split" NOT NULL,
	"exercise_id" integer NOT NULL,
	"position" smallint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session_exercises" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "session_exercises_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"session_id" integer NOT NULL,
	"exercise_id" integer NOT NULL,
	"position" smallint NOT NULL,
	"skipped" boolean DEFAULT false NOT NULL,
	"added" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "todos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "todos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title" text NOT NULL,
	"notes" text,
	"category" text,
	"priority" "priority" DEFAULT 'medium' NOT NULL,
	"due_date" date,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workout_schedule" (
	"day_of_week" smallint PRIMARY KEY NOT NULL,
	"split" "split",
	CONSTRAINT "workout_schedule_day_of_week_ck" CHECK ("workout_schedule"."day_of_week" between 0 and 6)
);
--> statement-breakpoint
CREATE TABLE "workout_sessions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "workout_sessions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"date" date NOT NULL,
	"split" "split" NOT NULL,
	"status" "session_status" DEFAULT 'planned' NOT NULL,
	"started_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "workout_sets" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "workout_sets_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"session_id" integer NOT NULL,
	"exercise_id" integer NOT NULL,
	"set_index" smallint NOT NULL,
	"reps" smallint NOT NULL,
	"weight_kg" numeric(6, 2),
	"rest_seconds" integer,
	"distance" numeric(6, 1),
	"feeling" smallint,
	"to_failure" boolean DEFAULT false NOT NULL,
	"side" "side",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workout_sets_feeling_ck" CHECK ("workout_sets"."feeling" between 1 and 5)
);
--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_parent_id_exercises_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_exercises" ADD CONSTRAINT "program_exercises_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_exercises" ADD CONSTRAINT "session_exercises_session_id_workout_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."workout_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_exercises" ADD CONSTRAINT "session_exercises_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sets" ADD CONSTRAINT "workout_sets_session_id_workout_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."workout_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sets" ADD CONSTRAINT "workout_sets_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "program_exercises_split_exercise_uq" ON "program_exercises" USING btree ("split","exercise_id");--> statement-breakpoint
CREATE UNIQUE INDEX "session_exercises_session_exercise_uq" ON "session_exercises" USING btree ("session_id","exercise_id");--> statement-breakpoint
CREATE INDEX "todos_completed_at_idx" ON "todos" USING btree ("completed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "workout_sessions_one_planned_per_day_uq" ON "workout_sessions" USING btree ("date") WHERE "workout_sessions"."status" = 'planned';--> statement-breakpoint
CREATE INDEX "workout_sessions_date_idx" ON "workout_sessions" USING btree ("date");--> statement-breakpoint
CREATE INDEX "workout_sets_session_idx" ON "workout_sets" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "workout_sets_exercise_created_idx" ON "workout_sets" USING btree ("exercise_id","created_at");