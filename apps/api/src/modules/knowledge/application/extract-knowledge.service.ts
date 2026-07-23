import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BAOS_QUEUE_NAMES } from '@baos/domain';
import { KNOWLEDGE_EXTRACTOR_AGENT_ID } from '@baos/agents';
import type { RootConfig } from '../../../config/configuration';
import { OrganizationService } from '../../tenant/organization.service';
import { ContentItemRepository } from '../../ingestion/infrastructure/content-item.repository';
import { ExecutionService } from '../../execution/application/execution.service';
import type { ExtractKnowledgeDto } from '../presentation/dto/extract-knowledge.dto';
import type { ExtractKnowledgeOptions } from './extract-knowledge.options';

@Injectable()
export class ExtractKnowledgeService {
  constructor(
    private readonly organizationService: OrganizationService,
    private readonly contentItemRepository: ContentItemRepository,
    private readonly executionService: ExecutionService,
    private readonly configService: ConfigService<RootConfig, true>,
  ) {}

  async enqueue(dto: ExtractKnowledgeDto, options: ExtractKnowledgeOptions = {}) {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const knowledge = this.configService.get('knowledge', { infer: true });
    const organization = await this.organizationService.findBySlug(
      ingestion.defaultOrganizationSlug,
    );

    const contentItem = await this.contentItemRepository.findById(dto.contentItemId);
    if (!contentItem || contentItem.organizationId !== organization.id) {
      throw new NotFoundException(`ContentItem not found: ${dto.contentItemId}`);
    }

    const processingVersion = options.force
      ? `${knowledge.processingVersion}-${Date.now()}`
      : knowledge.processingVersion;

    return this.executionService.enqueue({
      organizationId: organization.id,
      agentId: KNOWLEDGE_EXTRACTOR_AGENT_ID,
      queueName: BAOS_QUEUE_NAMES.KNOWLEDGE,
      trigger: 'api',
      input: {
        contentItemId: dto.contentItemId,
        rawContentId: dto.rawContentId ?? contentItem.rawContentId,
        targetLanguage: dto.targetLanguage ?? knowledge.targetLanguage,
        processingVersion,
        force: options.force === true,
      },
    });
  }
}
