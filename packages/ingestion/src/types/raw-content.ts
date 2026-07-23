export type RawContentMimeType = 'html' | 'json' | 'xml' | 'rss' | 'pdf' | 'text';

export type RawContentStatus = 'pending' | 'normalized' | 'failed';

export interface RawContent {
  source: string;
  sourceUrl: string | null;
  mimeType: RawContentMimeType;
  payload: string | Record<string, unknown>;
  headers?: Record<string, string>;
  language?: string;
  metadata?: Record<string, unknown>;
  fetchedAt: Date;
}

export interface RawContentRecord extends RawContent {
  id: string;
  organizationId: string;
  status: RawContentStatus;
  contentHash: string;
  errorMessage?: string | null;
}
