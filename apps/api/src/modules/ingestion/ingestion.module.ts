import { Module } from '@nestjs/common';
import { TenantModule } from '../tenant/tenant.module';
import { ExecutionModule } from '../execution/execution.module';
import { IngestionEngineService } from './application/ingestion-engine.service';
import { IngestionSourceFactory } from './application/ingestion-source.factory';
import { CollectContentService } from './application/collect-content.service';
import { ListContentService } from './application/list-content.service';
import { ContentItemRepository } from './infrastructure/content-item.repository';
import { IngestionPersistenceAdapter } from './infrastructure/ingestion-persistence.adapter';
import { MediaAssetRepository } from './infrastructure/media-asset.repository';
import { RawContentRepository } from './infrastructure/raw-content.repository';
import { IngestionController } from './ingestion.controller';

@Module({
  imports: [TenantModule, ExecutionModule],
  controllers: [IngestionController],
  providers: [
    RawContentRepository,
    ContentItemRepository,
    MediaAssetRepository,
    IngestionPersistenceAdapter,
    IngestionSourceFactory,
    IngestionEngineService,
    CollectContentService,
    ListContentService,
  ],
  exports: [
    IngestionEngineService,
    IngestionSourceFactory,
    IngestionPersistenceAdapter,
    ContentItemRepository,
    MediaAssetRepository,
  ],
})
export class IngestionModule {}
