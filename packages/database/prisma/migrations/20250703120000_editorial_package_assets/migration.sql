-- CreateEnum
CREATE TYPE "EditorialPackageAssetType" AS ENUM ('GENERATED_IMAGE', 'SOURCE_IMAGE', 'REFERENCE_IMAGE', 'PRESENTER_IMAGE', 'INFOGRAPHIC');

-- CreateEnum
CREATE TYPE "EditorialPackageAssetStatus" AS ENUM ('PENDING', 'GENERATING', 'GENERATED', 'FAILED');

-- CreateTable
CREATE TABLE "editorial_package_assets" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "editorial_package_id" TEXT NOT NULL,
    "slide_index" INTEGER NOT NULL,
    "asset_type" "EditorialPackageAssetType" NOT NULL,
    "provider" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "local_path" TEXT,
    "public_url" TEXT,
    "mime_type" TEXT,
    "status" "EditorialPackageAssetStatus" NOT NULL DEFAULT 'PENDING',
    "error" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "editorial_package_assets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "editorial_package_assets_organization_id_editorial_package_id_idx" ON "editorial_package_assets"("organization_id", "editorial_package_id");

-- CreateIndex
CREATE UNIQUE INDEX "editorial_package_assets_editorial_package_id_slide_index_key" ON "editorial_package_assets"("editorial_package_id", "slide_index");

-- AddForeignKey
ALTER TABLE "editorial_package_assets" ADD CONSTRAINT "editorial_package_assets_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "editorial_package_assets" ADD CONSTRAINT "editorial_package_assets_editorial_package_id_fkey" FOREIGN KEY ("editorial_package_id") REFERENCES "editorial_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
