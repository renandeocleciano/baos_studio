import { Injectable } from '@nestjs/common';
import {
  PrismaService,
  type Execution,
  type ExecutionArtifact,
  type ExecutionStep,
  type Prisma,
} from '@baos/database';
import type {
  ExecutionArtifactType,
  ExecutionStatus,
  ExecutionStepStatus,
  ExecutionTrigger,
} from '@baos/domain';

export interface CreateExecutionRecordInput {
  organizationId: string;
  agentId: string;
  queueName: string;
  trigger: ExecutionTrigger;
  input: Record<string, unknown>;
}

@Injectable()
export class ExecutionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateExecutionRecordInput): Promise<Execution> {
    return this.prisma.execution.create({
      data: {
        organizationId: input.organizationId,
        agentId: input.agentId,
        queueName: input.queueName,
        trigger: input.trigger,
        input: input.input as Prisma.InputJsonValue,
        status: 'pending',
      },
    });
  }

  async findById(id: string): Promise<
    | (Execution & { steps: ExecutionStep[]; artifacts: ExecutionArtifact[] })
    | null
  > {
    return this.prisma.execution.findUnique({
      where: { id },
      include: {
        steps: { orderBy: { stepIndex: 'asc' } },
        artifacts: { orderBy: { createdAt: 'asc' } },
      },
    });
  }

  async markQueued(id: string): Promise<void> {
    await this.prisma.execution.update({
      where: { id },
      data: { status: 'queued' },
    });
  }

  async markRunning(id: string): Promise<void> {
    await this.prisma.execution.update({
      where: { id },
      data: { status: 'running', startedAt: new Date() },
    });
  }

  async markCompleted(id: string, output: Record<string, unknown>): Promise<void> {
    await this.prisma.execution.update({
      where: { id },
      data: {
        status: 'completed',
        output: output as Prisma.InputJsonValue,
        completedAt: new Date(),
      },
    });
  }

  async markFailed(id: string, error: string): Promise<void> {
    await this.prisma.execution.update({
      where: { id },
      data: {
        status: 'failed',
        error,
        completedAt: new Date(),
      },
    });
  }

  async createStep(input: {
    executionId: string;
    stepIndex: number;
    agentId: string;
    stepInput?: Record<string, unknown>;
  }): Promise<ExecutionStep> {
    return this.prisma.executionStep.create({
      data: {
        executionId: input.executionId,
        stepIndex: input.stepIndex,
        agentId: input.agentId,
        input: input.stepInput as Prisma.InputJsonValue | undefined,
        status: 'pending',
      },
    });
  }

  async markStepRunning(stepId: string): Promise<void> {
    await this.prisma.executionStep.update({
      where: { id: stepId },
      data: { status: 'running', startedAt: new Date() },
    });
  }

  async markStepCompleted(
    stepId: string,
    output: Record<string, unknown>,
  ): Promise<void> {
    await this.prisma.executionStep.update({
      where: { id: stepId },
      data: {
        status: 'completed',
        output: output as Prisma.InputJsonValue,
        completedAt: new Date(),
      },
    });
  }

  async markStepFailed(stepId: string, error: string): Promise<void> {
    await this.prisma.executionStep.update({
      where: { id: stepId },
      data: {
        status: 'failed',
        error,
        completedAt: new Date(),
      },
    });
  }

  async createArtifact(input: {
    executionId: string;
    stepId?: string;
    artifactType: ExecutionArtifactType;
    label?: string;
    content?: unknown;
    textContent?: string;
    mimeType?: string;
    storagePath?: string;
    metadata?: Record<string, unknown>;
  }): Promise<ExecutionArtifact> {
    return this.prisma.executionArtifact.create({
      data: {
        executionId: input.executionId,
        stepId: input.stepId,
        artifactType: input.artifactType,
        label: input.label,
        content: input.content as Prisma.InputJsonValue | undefined,
        textContent: input.textContent,
        mimeType: input.mimeType,
        storagePath: input.storagePath,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  async updateStatus(id: string, status: ExecutionStatus): Promise<void> {
    await this.prisma.execution.update({
      where: { id },
      data: { status },
    });
  }
}
