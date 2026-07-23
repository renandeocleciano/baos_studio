import { findDuplicateReason } from '../deduplication/deduplication';
import { computeContentHash } from '../hashing/content-hash';
import type { MediaDownloader } from '../media/media-downloader';
import type { Normalizer } from '../normalizers/normalizer.interface';
import type { RawContent } from '../types/raw-content';
import type { IngestionLogger } from './ingestion-logger';
import type { IngestionPersistencePort } from './ingestion-persistence.port';

export interface CollectorLike {
  readonly source: string;
  collect(context: { limit?: number; logger: IngestionLogger }): Promise<RawContent[]>;
}

export interface IngestionPipelineResult {
  source: string;
  fetched: number;
  created: number;
  skipped: number;
  failed: number;
  mediaDownloaded: number;
}

export class IngestionPipeline {
  constructor(
    private readonly collector: CollectorLike,
    private readonly normalizer: Normalizer,
    private readonly persistence: IngestionPersistencePort,
    private readonly logger: IngestionLogger,
    private readonly mediaDownloader?: MediaDownloader,
  ) {}

  async run(
    organizationId: string,
    options?: { limit?: number },
  ): Promise<IngestionPipelineResult> {
    this.logger.info('Collector started', { source: this.collector.source });

    const existingKeys = await this.persistence.loadExistingKeys(organizationId);
    const rawContents = await this.collector.collect({
      limit: options?.limit,
      logger: this.logger,
    });

    let created = 0;
    let skipped = 0;
    let failed = 0;
    let mediaDownloaded = 0;

    for (const rawContent of rawContents) {
      const rawContentHash = computeContentHash(rawContent.payload);

      const duplicateReason = findDuplicateReason(
        {
          source: rawContent.source,
          sourceUrl: rawContent.sourceUrl,
          contentHash: rawContentHash,
        },
        existingKeys,
      );

      if (duplicateReason) {
        this.logger.info('Skipping duplicate', {
          source: rawContent.source,
          sourceUrl: rawContent.sourceUrl,
          reason: duplicateReason,
        });
        skipped += 1;
        continue;
      }

      try {
        this.logger.info('Normalizing', {
          source: rawContent.source,
          sourceUrl: rawContent.sourceUrl,
        });

        const contentItem = this.normalizer.normalize(rawContent);

        const normalizedDuplicate = findDuplicateReason(
          {
            source: contentItem.source,
            sourceUrl: contentItem.sourceUrl,
            contentHash: contentItem.contentHash,
          },
          existingKeys,
        );

        if (normalizedDuplicate) {
          this.logger.info('Skipping duplicate after normalization', {
            source: contentItem.source,
            sourceUrl: contentItem.sourceUrl,
            reason: normalizedDuplicate,
          });
          skipped += 1;
          continue;
        }

        this.logger.info('Persisting raw content', {
          source: rawContent.source,
          sourceUrl: rawContent.sourceUrl,
        });

        const rawRecord = await this.persistence.persistRawContent({
          organizationId,
          rawContent,
          contentHash: rawContentHash,
          status: 'normalized',
        });

        this.logger.info('Persisting content item', {
          source: contentItem.source,
          sourceUrl: contentItem.sourceUrl,
          rawContentId: rawRecord.id,
        });

        const contentRecord = await this.persistence.persistContentItem({
          organizationId,
          rawContentId: rawRecord.id,
          contentItem,
        });

        if (this.mediaDownloader && contentItem.images.length > 0) {
          this.logger.info('Downloading media', {
            source: contentItem.source,
            contentItemId: contentRecord.id,
            imageCount: contentItem.images.length,
          });

          const assets = await this.mediaDownloader.downloadImages({
            source: contentItem.source,
            contentItemId: contentRecord.id,
            images: contentItem.images,
            logger: this.logger,
          });

          if (assets.length > 0) {
            this.logger.info('Persisting media assets', {
              contentItemId: contentRecord.id,
              assetCount: assets.length,
            });

            const persisted = await this.persistence.persistMediaAssets({
              organizationId,
              contentItemId: contentRecord.id,
              assets,
            });

            mediaDownloaded += persisted.created;
          }
        }

        if (contentItem.sourceUrl) {
          existingKeys.sourceUrls.add(`${contentItem.source}::${contentItem.sourceUrl}`);
        }
        existingKeys.contentHashes.add(rawContentHash);
        existingKeys.contentHashes.add(contentItem.contentHash);

        created += 1;
      } catch (error) {
        failed += 1;
        const message = error instanceof Error ? error.message : 'Unknown error';

        this.logger.error('Failed to ingest item', {
          source: rawContent.source,
          sourceUrl: rawContent.sourceUrl,
          error: message,
        });

        try {
          await this.persistence.persistRawContent({
            organizationId,
            rawContent,
            contentHash: rawContentHash,
            status: 'failed',
            errorMessage: message,
          });
          existingKeys.contentHashes.add(rawContentHash);
        } catch (persistError) {
          this.logger.error('Failed to persist error record', {
            source: rawContent.source,
            sourceUrl: rawContent.sourceUrl,
            error: persistError instanceof Error ? persistError.message : 'Unknown error',
          });
        }
      }
    }

    this.logger.info('Completed', {
      source: this.collector.source,
      fetched: rawContents.length,
      created,
      skipped,
      failed,
      mediaDownloaded,
    });

    return {
      source: this.collector.source,
      fetched: rawContents.length,
      created,
      skipped,
      failed,
      mediaDownloaded,
    };
  }
}
