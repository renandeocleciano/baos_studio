export type ContentItemType =
  'ARTICLE' | 'VIDEO' | 'DOCUMENT' | 'RSS' | 'PODCAST' | 'SOCIAL_POST' | 'UNKNOWN';

export interface ContentMedia {
  url: string;
  alt?: string;
  width?: number;
  height?: number;
  position: number;
}

export interface ContentReference {
  url: string;
  text?: string;
  position: number;
}

export interface ContentItem {
  source: string;
  sourceUrl: string;
  contentType: ContentItemType;
  title: string;
  summary?: string;
  body: string;
  publishedAt: Date;
  language: string;
  author?: string;
  images: ContentMedia[];
  videos: string[];
  tags: string[];
  entities: string[];
  references: ContentReference[];
  metadata: Record<string, unknown>;
  rawContentId?: string;
  contentHash: string;
}

export interface ContentItemRecord extends ContentItem {
  id: string;
  organizationId: string;
  rawContentId: string;
  createdAt: Date;
}
