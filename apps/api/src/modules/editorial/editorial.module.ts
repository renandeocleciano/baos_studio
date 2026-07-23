import { Module } from '@nestjs/common';
import { AgentModule } from '../agent/agent.module';
import { DomainConfigModule } from '../domain-config/domain-config.module';
import { IngestionModule } from '../ingestion/ingestion.module';
import { KnowledgeModule } from '../knowledge/knowledge.module';
import { TenantModule } from '../tenant/tenant.module';
import { ComposeEditorialPackageService } from './application/compose-editorial-package.service';
import { CreateEditorialPackageService } from './application/create-editorial-package.service';
import { EditorialStyleGuideService } from './application/editorial-style-guide.service';
import { GetEditorialPackageService } from './application/get-editorial-package.service';
import { ListEditorialPackageAssetsService } from './application/list-editorial-package-assets.service';
import { ListFinalSlidesService } from './application/list-final-slides.service';
import { ListEditorialPackagesService } from './application/list-editorial-packages.service';
import { RenderEditorialPackageService } from './application/render-editorial-package.service';
import { CreativePlanRepository } from './infrastructure/creative-plan.repository';
import { EditorialPackageRepository } from './infrastructure/editorial-package.repository';
import { EditorialPackageAssetRepository } from './infrastructure/editorial-package-asset.repository';
import { FinalSlideAssetRepository } from './infrastructure/final-slide-asset.repository';
import { EditorialController } from './presentation/editorial.controller';

@Module({
  imports: [TenantModule, KnowledgeModule, AgentModule, DomainConfigModule, IngestionModule],
  controllers: [EditorialController],
  providers: [
    EditorialPackageRepository,
    EditorialPackageAssetRepository,
    CreativePlanRepository,
    FinalSlideAssetRepository,
    EditorialStyleGuideService,
    CreateEditorialPackageService,
    ListEditorialPackagesService,
    GetEditorialPackageService,
    ComposeEditorialPackageService,
    RenderEditorialPackageService,
    ListEditorialPackageAssetsService,
    ListFinalSlidesService,
  ],
  exports: [EditorialPackageRepository, CreativePlanRepository, FinalSlideAssetRepository],
})
export class EditorialModule {}
