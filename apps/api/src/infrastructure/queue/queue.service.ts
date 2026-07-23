import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  BAOS_QUEUE_NAMES,
  createQueue,
  enqueueCollectJob,
  enqueueKnowledgeJob,
} from '@baos/workflow-engine';
import type { Queue } from 'bullmq';
import type { CollectJobPayload, KnowledgeJobPayload } from '@baos/workflow-engine';
import type { RootConfig } from '../../config/configuration';

@Injectable()
export class QueueService implements OnModuleDestroy {
  readonly collectQueue: Queue;
  readonly knowledgeQueue: Queue;
  readonly workflowQueue: Queue;
  private readonly redisUrl: string;

  constructor(private readonly configService: ConfigService<RootConfig, true>) {
    const redis = this.configService.get('redis', { infer: true });
    this.redisUrl = redis.url;
    this.collectQueue = createQueue(BAOS_QUEUE_NAMES.COLLECT, this.redisUrl);
    this.knowledgeQueue = createQueue(BAOS_QUEUE_NAMES.KNOWLEDGE, this.redisUrl);
    this.workflowQueue = createQueue(BAOS_QUEUE_NAMES.WORKFLOW, this.redisUrl);
  }

  async enqueueCollect(payload: CollectJobPayload): Promise<string> {
    return enqueueCollectJob(this.collectQueue, payload);
  }

  async enqueueKnowledge(payload: KnowledgeJobPayload): Promise<string> {
    return enqueueKnowledgeJob(this.knowledgeQueue, payload);
  }

  async onModuleDestroy(): Promise<void> {
    await this.collectQueue.close();
    await this.knowledgeQueue.close();
    await this.workflowQueue.close();
  }
}
