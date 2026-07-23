-- CreateEnum
CREATE TYPE "CreativePlanStatus" AS ENUM ('DRAFT', 'COMPOSED', 'RENDERING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "FinalSlideAssetStatus" AS ENUM ('DRAFT', 'GENERATED', 'NEEDS_REVIEW', 'APPROVED', 'FAILED');

-- CreateTable
CREATE TABLE "creative_plans" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "editorial_package_id" TEXT NOT NULL,
    "selected_assets" JSONB NOT NULL DEFAULT '[]',
    "compositions" JSONB NOT NULL DEFAULT '[]',
    "prompts" JSONB NOT NULL DEFAULT '[]',
    "status" "CreativePlanStatus" NOT NULL DEFAULT 'DRAFT',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creative_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "final_slide_assets" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "editorial_package_id" TEXT NOT NULL,
    "slide_index" INTEGER NOT NULL,
    "local_path" TEXT,
    "public_url" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "status" "FinalSlideAssetStatus" NOT NULL DEFAULT 'DRAFT',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "final_slide_assets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "creative_plans_editorial_package_id_key" ON "creative_plans"("editorial_package_id");

-- CreateIndex
CREATE INDEX "creative_plans_organization_id_editorial_package_id_idx" ON "creative_plans"("organization_id", "editorial_package_id");

-- CreateIndex
CREATE INDEX "final_slide_assets_organization_id_editorial_package_id_idx" ON "final_slide_assets"("organization_id", "editorial_package_id");

-- CreateIndex
CREATE UNIQUE INDEX "final_slide_assets_editorial_package_id_slide_index_key" ON "final_slide_assets"("editorial_package_id", "slide_index");

-- AddForeignKey
ALTER TABLE "creative_plans" ADD CONSTRAINT "creative_plans_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creative_plans" ADD CONSTRAINT "creative_plans_editorial_package_id_fkey" FOREIGN KEY ("editorial_package_id") REFERENCES "editorial_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "final_slide_assets" ADD CONSTRAINT "final_slide_assets_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "final_slide_assets" ADD CONSTRAINT "final_slide_assets_editorial_package_id_fkey" FOREIGN KEY ("editorial_package_id") REFERENCES "editorial_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
