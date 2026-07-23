import { Queue, Worker, type Job, type JobsOptions, type WorkerOptions } from 'bullmq';
import { BAOS_QUEUE_NAMES, type BaosQueueName } from '@baos/domain';

export { BAOS_QUEUE_NAMES, type BaosQueueName };

export interface CollectJobPayload {
  executionId: string;
  organizationId: string;
  source: string;
  options?: Record<string, unknown>;
}

export interface KnowledgeJobPayload {
  executionId: string;
  organizationId: string;
  contentItemId: string;
  rawContentId?: string;
  targetLanguage?: string;
  processingVersion?: string;
  force?: boolean;
}

export interface WorkflowJobPayload {
  executionId: string;
  organizationId: string;
  workflowSlug: string;
  input?: Record<string, unknown>;
}

export type BaosJobPayload = CollectJobPayload | KnowledgeJobPayload | WorkflowJobPayload;

export interface QueueConnectionOptions {
  redisUrl: string;
}

export function createQueueConnectionOptions(redisUrl: string) {
  return {
    connection: { url: redisUrl, maxRetriesPerRequest: null },
  };
}

export function createQueue(
  queueName: BaosQueueName,
  redisUrl: string,
  defaultJobOptions?: JobsOptions,
): Queue {
  return new Queue(queueName, {
    ...createQueueConnectionOptions(redisUrl),
    defaultJobOptions: {
      removeOnComplete: 100,
      removeOnFail: 500,
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      ...defaultJobOptions,
    },
  });
}

export function createWorker<T extends BaosJobPayload>(
  queueName: BaosQueueName,
  redisUrl: string,
  processor: (job: Job<T>) => Promise<void>,
  options?: Omit<WorkerOptions, 'connection'>,
): Worker<T> {
  return new Worker<T>(queueName, processor, {
    ...createQueueConnectionOptions(redisUrl),
    concurrency: 2,
    ...options,
  });
}

export async function enqueueCollectJob(
  queue: Queue,
  payload: CollectJobPayload,
  options?: JobsOptions,
): Promise<string> {
  const job = await queue.add('collect', payload, options);
  return job.id ?? payload.executionId;
}

export async function enqueueKnowledgeJob(
  queue: Queue,
  payload: KnowledgeJobPayload,
  options?: JobsOptions,
): Promise<string> {
  const job = await queue.add('knowledge-extract', payload, options);
  return job.id ?? payload.executionId;
}

export async function enqueueWorkflowJob(
  queue: Queue,
  payload: WorkflowJobPayload,
  options?: JobsOptions,
): Promise<string> {
  const job = await queue.add('workflow-run', payload, options);
  return job.id ?? payload.executionId;
}
