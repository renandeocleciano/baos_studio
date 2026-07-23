import type { MediaAssetRecord } from '../types/media-asset';
import type { ContentItem } from '../types/content-item';
import type { RawContent, RawContentStatus } from '../types/raw-content';

export interface PersistRawContentInput {
  organizationId: string;
  rawContent: RawContent;
  contentHash: string;
  status: RawContentStatus;
  errorMessage?: string;
}

export interface PersistContentItemInput {
  organizationId: string;
  rawContentId: string;
  contentItem: ContentItem;
}

export interface PersistMediaAssetsInput {
  organizationId: string;
  contentItemId: string;
  assets: MediaAssetRecord[];
}

export interface IngestionPersistencePort {
  loadExistingKeys(organizationId: string): Promise<{
    sourceUrls: Set<string>;
    contentHashes: Set<string>;
  }>;
  persistRawContent(input: PersistRawContentInput): Promise<{ id: string }>;
  persistContentItem(input: PersistContentItemInput): Promise<{ id: string }>;
  persistMediaAssets(input: PersistMediaAssetsInput): Promise<{ created: number }>;
}
