import { Module } from '@nestjs/common';
import { IngestionPipelineFactory } from './ingestion-pipeline.factory';
import { ContentItemRepository } from './infrastructure/content-item.repository';
import { IngestionPersistenceAdapter } from './infrastructure/ingestion-persistence.adapter';
import { MediaAssetRepository } from './infrastructure/media-asset.repository';
import { RawContentRepository } from './infrastructure/raw-content.repository';

@Module({
  providers: [
    RawContentRepository,
    ContentItemRepository,
    MediaAssetRepository,
    IngestionPersistenceAdapter,
    IngestionPipelineFactory,
  ],
  exports: [IngestionPipelineFactory],
})
export class IngestionModule {}
