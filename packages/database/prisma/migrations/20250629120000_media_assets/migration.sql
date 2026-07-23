CREATE TABLE "media_assets" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "news_item_id" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "local_path" TEXT NOT NULL,
    "content_hash" TEXT NOT NULL,
    "mime_type" TEXT,
    "file_name" TEXT NOT NULL,
    "alt" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "position" INTEGER NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "media_assets_organization_id_news_item_id_source_url_key"
    ON "media_assets"("organization_id", "news_item_id", "source_url");
CREATE INDEX "media_assets_news_item_id_idx" ON "media_assets"("news_item_id");

ALTER TABLE "media_assets"
    ADD CONSTRAINT "media_assets_organization_id_fkey"
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "media_assets"
    ADD CONSTRAINT "media_assets_news_item_id_fkey"
    FOREIGN KEY ("news_item_id") REFERENCES "news_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
