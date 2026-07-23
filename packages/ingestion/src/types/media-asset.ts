export interface MediaAssetRecord {
  sourceUrl: string;
  localPath: string;
  contentHash: string;
  mimeType?: string;
  fileName: string;
  alt?: string;
  width?: number;
  height?: number;
  position: number;
  metadata?: Record<string, unknown>;
}
