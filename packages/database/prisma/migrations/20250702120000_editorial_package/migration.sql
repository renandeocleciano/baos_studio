-- CreateEnum
CREATE TYPE "EditorialFormat" AS ENUM ('NEWS', 'EXPLAINER', 'HISTORICAL_COMPARISON', 'TECHNICAL_ANALYSIS', 'TIMELINE', 'CURIOSITY');

-- CreateEnum
CREATE TYPE "EditorialPackageStatus" AS ENUM ('completed', 'failed');

-- CreateTable
CREATE TABLE "editorial_packages" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "content_item_id" TEXT NOT NULL,
    "editorial_knowledge_id" TEXT NOT NULL,
    "editorial_title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "objective" TEXT NOT NULL,
    "format" "EditorialFormat" NOT NULL,
    "tone" TEXT NOT NULL,
    "persona" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "main_message" TEXT NOT NULL,
    "hook" TEXT NOT NULL,
    "slide_count" INTEGER NOT NULL,
    "script" JSONB NOT NULL DEFAULT '[]',
    "slide_art_directions" JSONB NOT NULL DEFAULT '[]',
    "editorial_notes" TEXT,
    "cta" TEXT NOT NULL,
    "sources" JSONB NOT NULL DEFAULT '[]',
    "confidence" DOUBLE PRECISION NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "status" "EditorialPackageStatus" NOT NULL DEFAULT 'completed',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "editorial_packages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "editorial_packages_organization_id_created_at_idx" ON "editorial_packages"("organization_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "editorial_packages_content_item_id_idx" ON "editorial_packages"("content_item_id");

-- CreateIndex
CREATE INDEX "editorial_packages_editorial_knowledge_id_idx" ON "editorial_packages"("editorial_knowledge_id");

-- AddForeignKey
ALTER TABLE "editorial_packages" ADD CONSTRAINT "editorial_packages_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "editorial_packages" ADD CONSTRAINT "editorial_packages_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "editorial_packages" ADD CONSTRAINT "editorial_packages_editorial_knowledge_id_fkey" FOREIGN KEY ("editorial_knowledge_id") REFERENCES "editorial_knowledge"("id") ON DELETE CASCADE ON UPDATE CASCADE;
