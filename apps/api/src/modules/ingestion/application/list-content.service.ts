import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RootConfig } from '../../../config/configuration';
import { OrganizationService } from '../../tenant/organization.service';
import { ContentItemRepository } from '../infrastructure/content-item.repository';
import { toContentItemResponse, type ContentItemResponse } from './dto/content-item.response';

@Injectable()
export class ListContentService {
  constructor(
    private readonly organizationService: OrganizationService,
    private readonly contentItemRepository: ContentItemRepository,
    private readonly configService: ConfigService<RootConfig, true>,
  ) {}

  async list(limit: number): Promise<ContentItemResponse[]> {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const organization = await this.organizationService.findBySlug(
      ingestion.defaultOrganizationSlug,
    );

    const records = await this.contentItemRepository.listByOrganization(organization.id, limit);
    return records.map(toContentItemResponse);
  }
}
