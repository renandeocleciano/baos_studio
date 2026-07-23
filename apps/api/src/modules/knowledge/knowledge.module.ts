import { Module } from '@nestjs/common';
import { TenantModule } from '../tenant/tenant.module';
import { ExecutionModule } from '../execution/execution.module';
import { IngestionModule } from '../ingestion/ingestion.module';
import { ExtractKnowledgeService } from './application/extract-knowledge.service';
import { GetKnowledgeService } from './application/get-knowledge.service';
import { ListKnowledgeService } from './application/list-knowledge.service';
import { EditorialKnowledgeRepository } from './infrastructure/editorial-knowledge.repository';
import { KnowledgeController } from './presentation/knowledge.controller';

@Module({
  imports: [TenantModule, ExecutionModule, IngestionModule],
  controllers: [KnowledgeController],
  providers: [
    EditorialKnowledgeRepository,
    ListKnowledgeService,
    GetKnowledgeService,
    ExtractKnowledgeService,
  ],
  exports: [EditorialKnowledgeRepository],
})
export class KnowledgeModule {}
