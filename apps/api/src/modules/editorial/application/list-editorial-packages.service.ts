import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RootConfig } from '../../../config/configuration';
import { OrganizationService } from '../../tenant/organization.service';
import { toEditorialPackageResponse, type EditorialPackageResponse } from './editorial-package.mapper';
import { EditorialPackageRepository } from '../infrastructure/editorial-package.repository';

@Injectable()
export class ListEditorialPackagesService {
  constructor(
    private readonly organizationService: OrganizationService,
    private readonly editorialPackageRepository: EditorialPackageRepository,
    private readonly configService: ConfigService<RootConfig, true>,
  ) {}

  async list(limit = 20): Promise<EditorialPackageResponse[]> {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const organization = await this.organizationService.findBySlug(
      ingestion.defaultOrganizationSlug,
    );

    const records = await this.editorialPackageRepository.listByOrganization(
      organization.id,
      limit,
    );

    return records.map(toEditorialPackageResponse);
  }
}
