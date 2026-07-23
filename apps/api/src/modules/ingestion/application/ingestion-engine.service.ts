import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { SupportedCollectorSource } from '@baos/collector';
import type { IngestionPipelineResult } from '@baos/ingestion';
import type { RootConfig } from '../../../config/configuration';
import { OrganizationService } from '../../tenant/organization.service';
import type { CollectRunOptions } from './collect-run.options';
import { IngestionSourceFactory } from './ingestion-source.factory';
import { IngestionPersistenceAdapter } from '../infrastructure/ingestion-persistence.adapter';

@Injectable()
export class IngestionEngineService {
  private readonly logger = new Logger(IngestionEngineService.name);

  constructor(
    private readonly organizationService: OrganizationService,
    private readonly sourceFactory: IngestionSourceFactory,
    private readonly persistenceAdapter: IngestionPersistenceAdapter,
    private readonly configService: ConfigService<RootConfig, true>,
  ) {}

  async collect(
    source: SupportedCollectorSource = 'formula1',
    options?: CollectRunOptions,
  ): Promise<IngestionPipelineResult> {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const organization = await this.organizationService.findBySlug(
      ingestion.defaultOrganizationSlug,
    );

    const pipeline = this.sourceFactory.createPipeline(
      source,
      this.persistenceAdapter,
      {
        info: (message, context) => this.logger.log({ ...context }, message),
        error: (message, context) => this.logger.error({ ...context }, message),
      },
      options,
    );

    return pipeline.run(organization.id, {
      limit: options?.limit ?? ingestion.defaultCollectLimit,
    });
  }
}
