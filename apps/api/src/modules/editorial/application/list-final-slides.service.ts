import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RootConfig } from '../../../config/configuration';
import { OrganizationService } from '../../tenant/organization.service';
import { EditorialPackageRepository } from '../infrastructure/editorial-package.repository';
import { FinalSlideAssetRepository } from '../infrastructure/final-slide-asset.repository';
import {
  toFinalSlideAssetResponse,
  type FinalSlideAssetResponse,
} from './final-slide-asset.mapper';

@Injectable()
export class ListFinalSlidesService {
  constructor(
    private readonly organizationService: OrganizationService,
    private readonly editorialPackageRepository: EditorialPackageRepository,
    private readonly finalSlideAssetRepository: FinalSlideAssetRepository,
    private readonly configService: ConfigService<RootConfig, true>,
  ) {}

  async list(packageId: string): Promise<FinalSlideAssetResponse[]> {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const organization = await this.organizationService.findBySlug(
      ingestion.defaultOrganizationSlug,
    );

    const editorialPackage = await this.editorialPackageRepository.findById(packageId);
    if (!editorialPackage || editorialPackage.organizationId !== organization.id) {
      throw new NotFoundException(`Editorial package not found: ${packageId}`);
    }

    const slides = await this.finalSlideAssetRepository.listByPackageId(packageId);
    return slides.map(toFinalSlideAssetResponse);
  }
}
