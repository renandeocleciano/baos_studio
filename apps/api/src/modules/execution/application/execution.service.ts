import { Injectable, NotFoundException } from '@nestjs/common';
import { BAOS_QUEUE_NAMES } from '@baos/domain';
import type { ExecutionProgress, ExecutionTrigger } from '@baos/domain';
import { QueueService } from '../../../infrastructure/queue/queue.service';
import { ExecutionRepository } from '../infrastructure/execution.repository';

export interface EnqueueExecutionInput {
  organizationId: string;
  agentId: string;
  queueName: string;
  trigger: ExecutionTrigger;
  input: Record<string, unknown>;
}

@Injectable()
export class ExecutionService {
  constructor(
    private readonly executionRepository: ExecutionRepository,
    private readonly queueService: QueueService,
  ) {}

  async enqueue(input: EnqueueExecutionInput): Promise<{ executionId: string; status: string }> {
    const execution = await this.executionRepository.create({
      organizationId: input.organizationId,
      agentId: input.agentId,
      queueName: input.queueName,
      trigger: input.trigger,
      input: input.input,
    });

    await this.executionRepository.createStep({
      executionId: execution.id,
      stepIndex: 0,
      agentId: input.agentId,
      stepInput: input.input,
    });

    if (input.queueName === BAOS_QUEUE_NAMES.COLLECT) {
      await this.queueService.enqueueCollect({
        executionId: execution.id,
        organizationId: input.organizationId,
        source: String(input.input.source ?? 'formula1'),
        options: input.input,
      });
    } else if (input.queueName === BAOS_QUEUE_NAMES.KNOWLEDGE) {
      await this.queueService.enqueueKnowledge({
        executionId: execution.id,
        organizationId: input.organizationId,
        contentItemId: String(input.input.contentItemId),
        rawContentId: input.input.rawContentId as string | undefined,
        targetLanguage: input.input.targetLanguage as string | undefined,
        processingVersion: input.input.processingVersion as string | undefined,
        force: input.input.force as boolean | undefined,
      });
    } else {
      throw new Error(`Unsupported queue: ${input.queueName}`);
    }

    await this.executionRepository.markQueued(execution.id);

    return { executionId: execution.id, status: 'queued' };
  }

  async getById(id: string): Promise<ExecutionProgress> {
    const execution = await this.executionRepository.findById(id);
    if (!execution) {
      throw new NotFoundException(`Execution not found: ${id}`);
    }

    return {
      id: execution.id,
      organizationId: execution.organizationId,
      agentId: execution.agentId,
      queueName: execution.queueName,
      status: execution.status,
      trigger: execution.trigger,
      input: execution.input as Record<string, unknown>,
      output: (execution.output as Record<string, unknown> | null) ?? null,
      error: execution.error,
      startedAt: execution.startedAt?.toISOString() ?? null,
      completedAt: execution.completedAt?.toISOString() ?? null,
      createdAt: execution.createdAt.toISOString(),
      updatedAt: execution.updatedAt.toISOString(),
      steps: execution.steps.map((step) => ({
        id: step.id,
        stepIndex: step.stepIndex,
        agentId: step.agentId,
        status: step.status,
        error: step.error,
        startedAt: step.startedAt?.toISOString() ?? null,
        completedAt: step.completedAt?.toISOString() ?? null,
      })),
    };
  }
}
