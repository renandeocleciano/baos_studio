import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RootConfig } from '../../../config/configuration';
import { OrganizationService } from '../../tenant/organization.service';
import { toEditorialPackageResponse, type EditorialPackageResponse } from './editorial-package.mapper';
import { EditorialPackageRepository } from '../infrastructure/editorial-package.repository';

@Injectable()
export class GetEditorialPackageService {
  constructor(
    private readonly organizationService: OrganizationService,
    private readonly editorialPackageRepository: EditorialPackageRepository,
    private readonly configService: ConfigService<RootConfig, true>,
  ) {}

  async getById(id: string): Promise<EditorialPackageResponse> {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const organization = await this.organizationService.findBySlug(
      ingestion.defaultOrganizationSlug,
    );

    const record = await this.editorialPackageRepository.findById(id);
    if (!record || record.organizationId !== organization.id) {
      throw new NotFoundException(`EditorialPackage not found: ${id}`);
    }

    return toEditorialPackageResponse(record);
  }
}
