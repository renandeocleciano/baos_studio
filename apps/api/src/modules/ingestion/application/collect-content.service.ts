import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BAOS_QUEUE_NAMES } from '@baos/domain';
import { COLLECT_FORMULA1_AGENT_ID } from '@baos/agents';
import type { SupportedCollectorSource } from '@baos/collector';
import type { RootConfig } from '../../../config/configuration';
import { OrganizationService } from '../../tenant/organization.service';
import { ExecutionService } from '../../execution/application/execution.service';
import type { CollectRunOptions } from './collect-run.options';

@Injectable()
export class CollectContentService {
  constructor(
    private readonly organizationService: OrganizationService,
    private readonly executionService: ExecutionService,
    private readonly configService: ConfigService<RootConfig, true>,
  ) {}

  async enqueue(source: SupportedCollectorSource = 'formula1', options?: CollectRunOptions) {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const organization = await this.organizationService.findBySlug(
      ingestion.defaultOrganizationSlug,
    );

    return this.executionService.enqueue({
      organizationId: organization.id,
      agentId: COLLECT_FORMULA1_AGENT_ID,
      queueName: BAOS_QUEUE_NAMES.COLLECT,
      trigger: 'api',
      input: {
        source,
        limit: options?.limit ?? ingestion.defaultCollectLimit,
        formula1: options?.formula1,
      },
    });
  }
}
