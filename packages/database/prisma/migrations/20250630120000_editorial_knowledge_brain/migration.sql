-- PRD 003A: Rename news domain to knowledge content model; add editorial_knowledge.

-- Enum: raw_news status → raw_content status
ALTER TYPE "RawNewsStatus" RENAME TO "RawContentStatus";

-- Tables: raw_news → raw_contents
ALTER TABLE "raw_news" RENAME TO "raw_contents";

-- Tables: news_items → content_items
ALTER TABLE "news_items" RENAME TO "content_items";

-- FK columns
ALTER TABLE "content_items" RENAME COLUMN "raw_news_id" TO "raw_content_id";
ALTER TABLE "media_assets" RENAME COLUMN "news_item_id" TO "content_item_id";

-- Raw payload format column (mime / transport type)
ALTER TABLE "raw_contents" RENAME COLUMN "content_type" TO "mime_type";

-- Optional raw content fields
ALTER TABLE "raw_contents" ADD COLUMN IF NOT EXISTS "language" TEXT;
ALTER TABLE "raw_contents" ADD COLUMN IF NOT EXISTS "metadata" JSONB NOT NULL DEFAULT '{}';

-- Semantic content type on normalized items
CREATE TYPE "ContentItemType" AS ENUM (
  'ARTICLE',
  'VIDEO',
  'DOCUMENT',
  'RSS',
  'PODCAST',
  'SOCIAL_POST',
  'UNKNOWN'
);

ALTER TABLE "content_items"
  ADD COLUMN "content_type" "ContentItemType" NOT NULL DEFAULT 'ARTICLE';

-- Knowledge processing status
CREATE TYPE "KnowledgeProcessingStatus" AS ENUM (
  'pending',
  'processing',
  'completed',
  'failed'
);

CREATE TABLE "editorial_knowledge" (
  "id" TEXT NOT NULL,
  "organization_id" TEXT NOT NULL,
  "content_item_id" TEXT NOT NULL,
  "raw_content_id" TEXT NOT NULL,
  "source_language" TEXT,
  "target_language" TEXT,
  "translated_title" TEXT,
  "translated_summary" TEXT,
  "translated_body" TEXT,
  "facts" JSONB NOT NULL DEFAULT '[]',
  "entities" JSONB NOT NULL DEFAULT '[]',
  "relationships" JSONB NOT NULL DEFAULT '[]',
  "events" JSONB NOT NULL DEFAULT '[]',
  "people" JSONB NOT NULL DEFAULT '[]',
  "organizations" JSONB NOT NULL DEFAULT '[]',
  "locations" JSONB NOT NULL DEFAULT '[]',
  "products" JSONB NOT NULL DEFAULT '[]',
  "topics" JSONB NOT NULL DEFAULT '[]',
  "concepts" JSONB NOT NULL DEFAULT '[]',
  "keywords" JSONB NOT NULL DEFAULT '[]',
  "timeline" JSONB NOT NULL DEFAULT '[]',
  "references" JSONB NOT NULL DEFAULT '[]',
  "citations" JSONB NOT NULL DEFAULT '[]',
  "knowledge_quality" TEXT,
  "technical_depth" TEXT,
  "historical_relevance" TEXT,
  "confidence_score" DOUBLE PRECISION,
  "llm_provider" TEXT,
  "llm_model" TEXT,
  "prompt_version" TEXT,
  "processing_version" TEXT,
  "processing_status" "KnowledgeProcessingStatus" NOT NULL DEFAULT 'pending',
  "processing_error" TEXT,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "editorial_knowledge_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "editorial_knowledge_organization_id_content_item_id_processing_key"
  ON "editorial_knowledge"("organization_id", "content_item_id", "processing_version");

CREATE INDEX "editorial_knowledge_organization_id_created_at_idx"
  ON "editorial_knowledge"("organization_id", "created_at" DESC);

CREATE INDEX "editorial_knowledge_content_item_id_idx"
  ON "editorial_knowledge"("content_item_id");

ALTER TABLE "editorial_knowledge"
  ADD CONSTRAINT "editorial_knowledge_organization_id_fkey"
  FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "editorial_knowledge"
  ADD CONSTRAINT "editorial_knowledge_content_item_id_fkey"
  FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "editorial_knowledge"
  ADD CONSTRAINT "editorial_knowledge_raw_content_id_fkey"
  FOREIGN KEY ("raw_content_id") REFERENCES "raw_contents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
