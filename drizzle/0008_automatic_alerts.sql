ALTER TYPE "public"."reminder_kind" ADD VALUE 'streak';--> statement-breakpoint
DROP INDEX "reminder_deliveries_user_idx";--> statement-breakpoint
DROP INDEX "reminder_deliveries_item_uq";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "bill_alerts" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "streak_alerts" boolean DEFAULT true NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "reminder_deliveries_item_uq" ON "reminder_deliveries" USING btree ("user_id","kind","item_id","date","fire_at");