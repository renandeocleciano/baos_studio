import { Module } from '@nestjs/common';
import { AppConfigModule } from './infrastructure/config/app-config.module';
import { DatabaseModule } from './infrastructure/database/database.module';
import { HealthModule } from './infrastructure/health/health.module';
import { ObservabilityModule } from './infrastructure/observability/observability.module';
import { AgentModule } from './modules/agent/agent.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { ArtModule } from './modules/art/art.module';
import { DomainConfigModule } from './modules/domain-config/domain-config.module';
import { EditorialModule } from './modules/editorial/editorial.module';
import { IamModule } from './modules/iam/iam.module';
import { IngestionModule } from './modules/ingestion/ingestion.module';
import { IntelligenceModule } from './modules/intelligence/intelligence.module';
import { KnowledgeModule } from './modules/knowledge/knowledge.module';
import { ExecutionModule } from './modules/execution/execution.module';
import { QueueModule } from './infrastructure/queue/queue.module';
import { PublishingModule } from './modules/publishing/publishing.module';
import { TenantModule } from './modules/tenant/tenant.module';
import { WorkflowModule } from './modules/workflow/workflow.module';

@Module({
  imports: [
    AppConfigModule,
    ObservabilityModule,
    DatabaseModule,
    HealthModule,
    QueueModule,
    IamModule,
    TenantModule,
    DomainConfigModule,
    IngestionModule,
    KnowledgeModule,
    ExecutionModule,
    IntelligenceModule,
    EditorialModule,
    ArtModule,
    PublishingModule,
    AnalyticsModule,
    WorkflowModule,
    AgentModule,
  ],
})
export class AppModule {}
