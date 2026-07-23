import type { ContentItemType } from '@baos/ingestion';

export interface ContentItemResponse {
  id: string;
  organizationId: string;
  rawContentId: string;
  source: string;
  sourceUrl: string;
  contentType: ContentItemType;
  title: string;
  summary: string | null;
  body: string;
  publishedAt: string;
  language: string;
  author: string | null;
  images: unknown;
  videos: unknown;
  tags: unknown;
  entities: unknown;
  references: unknown;
  metadata: unknown;
  contentHash: string;
  createdAt: string;
}

export function toContentItemResponse(record: {
  id: string;
  organizationId: string;
  rawContentId: string;
  source: string;
  sourceUrl: string;
  contentType: ContentItemType;
  title: string;
  summary: string | null;
  body: string;
  publishedAt: Date;
  language: string;
  author: string | null;
  images: unknown;
  videos: unknown;
  tags: unknown;
  entities: unknown;
  references: unknown;
  metadata: unknown;
  contentHash: string;
  createdAt: Date;
}): ContentItemResponse {
  return {
    id: record.id,
    organizationId: record.organizationId,
    rawContentId: record.rawContentId,
    source: record.source,
    sourceUrl: record.sourceUrl,
    contentType: record.contentType,
    title: record.title,
    summary: record.summary,
    body: record.body,
    publishedAt: record.publishedAt.toISOString(),
    language: record.language,
    author: record.author,
    images: record.images,
    videos: record.videos,
    tags: record.tags,
    entities: record.entities,
    references: record.references,
    metadata: record.metadata,
    contentHash: record.contentHash,
    createdAt: record.createdAt.toISOString(),
  };
}
