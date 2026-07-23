import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { posix } from 'node:path';
import type { ContentMedia } from '../types/content-item';
import type { MediaAssetRecord } from '../types/media-asset';
import type { IngestionLogger } from '../pipeline/ingestion-logger';
import { DEFAULT_USER_AGENT } from './http-client';

export interface MediaDownloadRequest {
  source: string;
  contentItemId: string;
  images: ContentMedia[];
  logger?: IngestionLogger;
}

export interface MediaDownloaderConfig {
  storageRoot: string;
  fetchImpl?: typeof fetch;
  userAgent?: string;
}

export class MediaDownloader {
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly config: MediaDownloaderConfig) {
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  async downloadImages(request: MediaDownloadRequest): Promise<MediaAssetRecord[]> {
    const assets: MediaAssetRecord[] = [];
    const targetDir = join(this.config.storageRoot, 'media', request.source, request.contentItemId);

    for (const image of request.images) {
      try {
        request.logger?.info('Downloading image', {
          contentItemId: request.contentItemId,
          sourceUrl: image.url,
          position: image.position,
        });

        const response = await this.fetchImpl(image.url, {
          headers: {
            'User-Agent': this.config.userAgent ?? DEFAULT_USER_AGENT,
            Accept: 'image/*,*/*',
          },
        });

        if (!response.ok) {
          throw new Error(`Image request failed with status ${response.status}`);
        }

        const buffer = Buffer.from(await response.arrayBuffer());
        const contentHash = createHash('sha256').update(buffer).digest('hex');
        const mimeType = response.headers.get('content-type') ?? undefined;
        const fileName = buildFileName(contentHash, mimeType, image.url);
        const localPath = join(targetDir, fileName);
        const relativePath = posix.join('media', request.source, request.contentItemId, fileName);

        await mkdir(dirname(localPath), { recursive: true });
        await writeFile(localPath, buffer);

        assets.push({
          sourceUrl: image.url,
          localPath: relativePath,
          contentHash,
          mimeType,
          fileName,
          alt: image.alt,
          width: image.width,
          height: image.height,
          position: image.position,
        });
      } catch (error) {
        request.logger?.error('Failed to download image', {
          contentItemId: request.contentItemId,
          sourceUrl: image.url,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return assets;
  }
}

function buildFileName(
  contentHash: string,
  mimeType: string | undefined,
  sourceUrl: string,
): string {
  const extension = resolveExtension(mimeType, sourceUrl);
  return `${contentHash}${extension}`;
}

function resolveExtension(mimeType: string | undefined, sourceUrl: string): string {
  if (mimeType?.includes('png')) {
    return '.png';
  }

  if (mimeType?.includes('webp')) {
    return '.webp';
  }

  if (mimeType?.includes('gif')) {
    return '.gif';
  }

  if (mimeType?.includes('jpeg') || mimeType?.includes('jpg')) {
    return '.jpg';
  }

  const urlPath = new URL(sourceUrl).pathname.toLowerCase();
  if (urlPath.endsWith('.png')) return '.png';
  if (urlPath.endsWith('.webp')) return '.webp';
  if (urlPath.endsWith('.gif')) return '.gif';
  if (urlPath.endsWith('.jpg') || urlPath.endsWith('.jpeg')) return '.jpg';

  return '.bin';
}
