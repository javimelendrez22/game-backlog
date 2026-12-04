ALTER TABLE "games" ADD COLUMN "completed_at" timestamp with time zone;
UPDATE "games" SET "completed_at" = NOW() WHERE "status" = 'completed';