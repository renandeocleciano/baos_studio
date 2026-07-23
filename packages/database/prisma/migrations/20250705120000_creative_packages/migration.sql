-- AlterTable
ALTER TABLE "creative_plans" ADD COLUMN IF NOT EXISTS "creative_packages" JSONB NOT NULL DEFAULT '[]';
