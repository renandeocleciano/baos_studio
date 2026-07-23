import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCollector, type SupportedCollectorSource } from '@baos/collector';
import {
  Formula1Normalizer,
  IngestionPipeline,
  MediaDownloader,
  type IngestionLogger,
} from '@baos/ingestion';
import type { WorkersRootConfig } from '../../config/configuration';
import { IngestionPersistenceAdapter } from './infrastructure/ingestion-persistence.adapter';

@Injectable()
export class IngestionPipelineFactory {
  private readonly logger = new Logger(IngestionPipelineFactory.name);

  constructor(
    private readonly configService: ConfigService<WorkersRootConfig, true>,
    private readonly persistence: IngestionPersistenceAdapter,
  ) {}

  create(source: SupportedCollectorSource = 'formula1'): IngestionPipeline {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const formula1 = this.configService.get('formula1', { infer: true });
    const storage = this.configService.get('storage', { infer: true });

    const collector = createCollector({
      source,
      formula1: {
        defaultLimit: ingestion.defaultCollectLimit,
        pagination: {
          startPage: formula1.startPage,
          endPage: formula1.endPage,
          delayBetweenPagesMs: formula1.pageDelayMs,
          stopOnEmptyPage: formula1.stopOnEmptyPage,
        },
      },
    });

    const logger: IngestionLogger = {
      info: (message, context) => this.logger.log({ ...context }, message),
      error: (message, context) => this.logger.error({ ...context }, message),
    };

    return new IngestionPipeline(
      collector,
      new Formula1Normalizer(),
      this.persistence,
      logger,
      new MediaDownloader({ storageRoot: storage.root }),
    );
  }
}
