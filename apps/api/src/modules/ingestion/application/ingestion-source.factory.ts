import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCollector, type SupportedCollectorSource } from '@baos/collector';
import {
  Formula1Normalizer,
  IngestionPipeline,
  MediaDownloader,
  type IngestionLogger,
  type Normalizer,
} from '@baos/ingestion';
import type { RootConfig } from '../../../config/configuration';
import type { CollectRunOptions } from './collect-run.options';
import { IngestionPersistenceAdapter } from '../infrastructure/ingestion-persistence.adapter';

@Injectable()
export class IngestionSourceFactory {
  constructor(private readonly configService: ConfigService<RootConfig, true>) {}

  createCollector(source: SupportedCollectorSource, options?: CollectRunOptions) {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const formula1 = this.configService.get('formula1', { infer: true });

    return createCollector({
      source,
      formula1: {
        defaultLimit: options?.limit ?? ingestion.defaultCollectLimit,
        pagination: {
          startPage: options?.formula1?.startPage ?? formula1.startPage,
          endPage: options?.formula1?.endPage ?? formula1.endPage,
          delayBetweenPagesMs: options?.formula1?.pageDelayMs ?? formula1.pageDelayMs,
          stopOnEmptyPage: options?.formula1?.stopOnEmptyPage ?? formula1.stopOnEmptyPage,
        },
      },
    });
  }

  createNormalizer(source: SupportedCollectorSource): Normalizer {
    if (source === 'formula1') {
      return new Formula1Normalizer();
    }

    throw new Error(`Unsupported normalizer source: ${source}`);
  }

  createMediaDownloader(): MediaDownloader {
    const storage = this.configService.get('storage', { infer: true });
    return new MediaDownloader({ storageRoot: storage.root });
  }

  createPipeline(
    source: SupportedCollectorSource,
    persistence: IngestionPersistenceAdapter,
    logger: IngestionLogger,
    options?: CollectRunOptions,
  ): IngestionPipeline {
    return new IngestionPipeline(
      this.createCollector(source, options),
      this.createNormalizer(source),
      persistence,
      logger,
      this.createMediaDownloader(),
    );
  }
}
