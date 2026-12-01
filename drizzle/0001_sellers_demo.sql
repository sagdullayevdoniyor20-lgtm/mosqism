ALTER TABLE "sellers" ADD COLUMN "demo" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Shu paytgacha bazadagi barcha do'konlar demo seed'dan
UPDATE "sellers" SET "demo" = true;
