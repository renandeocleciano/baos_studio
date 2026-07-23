import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RootConfig } from '../../../config/configuration';
import { OrganizationService } from '../../tenant/organization.service';
import { EditorialKnowledgeRepository } from '../infrastructure/editorial-knowledge.repository';
import {
  toEditorialKnowledgeResponse,
  type EditorialKnowledgeResponse,
} from './editorial-knowledge.mapper';

@Injectable()
export class ListKnowledgeService {
  constructor(
    private readonly organizationService: OrganizationService,
    private readonly editorialKnowledgeRepository: EditorialKnowledgeRepository,
    private readonly configService: ConfigService<RootConfig, true>,
  ) {}

  async list(limit: number): Promise<EditorialKnowledgeResponse[]> {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const organization = await this.organizationService.findBySlug(
      ingestion.defaultOrganizationSlug,
    );

    const records = await this.editorialKnowledgeRepository.listByOrganization(
      organization.id,
      limit,
    );
    return records.map(toEditorialKnowledgeResponse);
  }
}
