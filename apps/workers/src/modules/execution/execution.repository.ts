import { Injectable } from '@nestjs/common';
import { PrismaService, type Execution, type ExecutionStep, type Prisma } from '@baos/database';
import type { ExecutionArtifactType, ExecutionStatus } from '@baos/domain';

@Injectable()
export class ExecutionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<
    (Execution & { steps: ExecutionStep[] }) | null
  > {
    return this.prisma.execution.findUnique({
      where: { id },
      include: {
        steps: { orderBy: { stepIndex: 'asc' } },
      },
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
      data: { status: 'failed', error, completedAt: new Date() },
    });
  }

  async markStepRunning(stepId: string): Promise<void> {
    await this.prisma.executionStep.update({
      where: { id: stepId },
      data: { status: 'running', startedAt: new Date() },
    });
  }

  async markStepCompleted(stepId: string, output: Record<string, unknown>): Promise<void> {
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
      data: { status: 'failed', error, completedAt: new Date() },
    });
  }

  async createArtifact(input: {
    executionId: string;
    stepId?: string;
    artifactType: ExecutionArtifactType;
    label?: string;
    content?: unknown;
    textContent?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    await this.prisma.executionArtifact.create({
      data: {
        executionId: input.executionId,
        stepId: input.stepId,
        artifactType: input.artifactType,
        label: input.label,
        content: input.content as Prisma.InputJsonValue | undefined,
        textContent: input.textContent,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  async updateStatus(id: string, status: ExecutionStatus): Promise<void> {
    await this.prisma.execution.update({ where: { id }, data: { status } });
  }
}
