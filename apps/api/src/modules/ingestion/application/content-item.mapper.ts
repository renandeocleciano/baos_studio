import type { ContentItem } from '@baos/database';
import type { ContentItemResponse } from './dto/content-item.response';

export function toContentItemResponse(record: ContentItem): ContentItemResponse {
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
