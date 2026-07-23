import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RootConfig } from '../../../config/configuration';
import { OrganizationService } from '../../tenant/organization.service';
import { EditorialPackageRepository } from '../infrastructure/editorial-package.repository';
import { EditorialPackageAssetRepository } from '../infrastructure/editorial-package-asset.repository';
import {
  toEditorialPackageAssetResponse,
  type EditorialPackageAssetResponse,
} from './editorial-package-asset.mapper';

@Injectable()
export class ListEditorialPackageAssetsService {
  constructor(
    private readonly organizationService: OrganizationService,
    private readonly editorialPackageRepository: EditorialPackageRepository,
    private readonly editorialPackageAssetRepository: EditorialPackageAssetRepository,
    private readonly configService: ConfigService<RootConfig, true>,
  ) {}

  async list(packageId: string): Promise<EditorialPackageAssetResponse[]> {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const organization = await this.organizationService.findBySlug(
      ingestion.defaultOrganizationSlug,
    );

    const editorialPackage = await this.editorialPackageRepository.findById(packageId);
    if (!editorialPackage || editorialPackage.organizationId !== organization.id) {
      throw new NotFoundException(`Editorial package not found: ${packageId}`);
    }

    const assets = await this.editorialPackageAssetRepository.listByPackageId(packageId);
    return assets.map(toEditorialPackageAssetResponse);
  }
}
