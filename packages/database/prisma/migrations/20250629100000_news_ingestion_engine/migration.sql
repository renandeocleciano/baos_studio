-- Sprint 02: News Ingestion Engine

CREATE TYPE "RawNewsStatus" AS ENUM ('pending', 'normalized', 'failed');

DROP TABLE IF EXISTS "raw_items";

CREATE TABLE "raw_news" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "source_url" TEXT,
    "content_type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "headers" JSONB,
    "status" "RawNewsStatus" NOT NULL DEFAULT 'pending',
    "content_hash" TEXT NOT NULL,
    "fetched_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "error_message" TEXT,

    CONSTRAINT "raw_news_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "news_items" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "raw_news_id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "body" TEXT NOT NULL,
    "published_at" TIMESTAMP(3) NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "author" TEXT,
    "images" JSONB NOT NULL DEFAULT '[]',
    "videos" JSONB NOT NULL DEFAULT '[]',
    "tags" JSONB NOT NULL DEFAULT '[]',
    "entities" JSONB NOT NULL DEFAULT '[]',
    "references" JSONB NOT NULL DEFAULT '[]',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "content_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "news_items_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "raw_news_organization_id_source_content_hash_key" ON "raw_news"("organization_id", "source", "content_hash");
CREATE INDEX "raw_news_organization_id_fetched_at_idx" ON "raw_news"("organization_id", "fetched_at" DESC);

CREATE UNIQUE INDEX "news_items_organization_id_source_source_url_key" ON "news_items"("organization_id", "source", "source_url");
CREATE UNIQUE INDEX "news_items_organization_id_content_hash_key" ON "news_items"("organization_id", "content_hash");
CREATE INDEX "news_items_organization_id_published_at_idx" ON "news_items"("organization_id", "published_at" DESC);

ALTER TABLE "raw_news" ADD CONSTRAINT "raw_news_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "news_items" ADD CONSTRAINT "news_items_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "news_items" ADD CONSTRAINT "news_items_raw_news_id_fkey" FOREIGN KEY ("raw_news_id") REFERENCES "raw_news"("id") ON DELETE CASCADE ON UPDATE CASCADE;
