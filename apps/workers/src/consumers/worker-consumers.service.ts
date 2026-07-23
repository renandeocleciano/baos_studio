import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AgentRegistry, AgentRuntime } from '@baos/agent-runtime';
import {
  registerPlatformAgents,
  COLLECT_FORMULA1_AGENT_ID,
  KNOWLEDGE_EXTRACTOR_AGENT_ID,
  collectFormula1InputSchema,
  knowledgeExtractionInputSchema,
} from '@baos/agents';
import {
  createCollectFormula1Ports,
  createPrismaKnowledgeExtractorPorts,
  createEditorialKnowledgePorts,
} from '@baos/agent-adapters';
import { createLlmProvider } from '@baos/llm-gateway';
import { createImageProvider, DEFAULT_IMAGE_MODELS, parseImageProviderKind } from '@baos/image-gateway';
import { PrismaService } from '@baos/database';
import {
  BAOS_QUEUE_NAMES,
  createWorker,
  type CollectJobPayload,
  type KnowledgeJobPayload,
} from '@baos/workflow-engine';
import { asOrganizationId } from '@baos/shared';
import type { WorkersRootConfig } from '../config/configuration';
import { ExecutionRepository } from '../modules/execution/execution.repository';
import { IngestionPipelineFactory } from '../modules/ingestion/ingestion-pipeline.factory';

@Injectable()
export class AgentRuntimeService implements OnModuleInit {
  private readonly logger = new Logger(AgentRuntimeService.name);
  readonly registry = new AgentRegistry();
  readonly runtime = new AgentRuntime(this.registry);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<WorkersRootConfig, true>,
    private readonly executionRepository: ExecutionRepository,
    private readonly ingestionPipelineFactory: IngestionPipelineFactory,
  ) {}

  onModuleInit(): void {
    const llm = this.configService.get('llm', { infer: true });
    const knowledge = this.configService.get('knowledge', { infer: true });
    const editorial = this.configService.get('editorial', { infer: true });
    const storage = this.configService.get('storage', { infer: true });

    const llmProvider = createLlmProvider({
      provider: llm.provider,
      model: llm.model,
      openaiApiKey: llm.openaiApiKey,
      anthropicApiKey: llm.anthropicApiKey,
      geminiApiKey: llm.geminiApiKey,
    });

    const imageProvider = createImageProvider({
      provider: parseImageProviderKind(process.env.BAOS_IMAGE_PROVIDER),
      model: process.env.BAOS_IMAGE_MODEL ?? DEFAULT_IMAGE_MODELS.OPENAI,
      openaiApiKey: process.env.OPENAI_API_KEY,
    });

    registerPlatformAgents(this.registry, {
      knowledgeExtractor: {
        ports: createPrismaKnowledgeExtractorPorts({
          prisma: this.prisma,
          onArtifact: async (artifact) => {
            if (!artifact.executionId) return;
            await this.executionRepository.createArtifact({
              executionId: artifact.executionId,
              stepId: artifact.stepId,
              artifactType: artifact.artifactType,
              label: artifact.label,
              content: artifact.content,
              textContent: artifact.textContent,
              metadata: artifact.metadata,
            });
          },
        }),
        config: {
          promptVersion: knowledge.promptVersion,
          processingVersion: knowledge.processingVersion,
          targetLanguage: knowledge.targetLanguage,
          llmModel: llm.model,
          llmProvider,
        },
      },
      collectFormula1: {
        ports: createCollectFormula1Ports({
          createPipeline: () => this.ingestionPipelineFactory.create('formula1'),
        }),
      },
      editorialDirector: {
        ports: createEditorialKnowledgePorts({ prisma: this.prisma }),
        config: {
          promptVersion: editorial.directorPromptVersion,
          llmModel: llm.model,
          llmProvider,
        },
      },
      editorialPlanner: {
        ports: createEditorialKnowledgePorts({ prisma: this.prisma }),
        config: {
          promptVersion: editorial.plannerPromptVersion,
          llmModel: llm.model,
          llmProvider,
        },
      },
      artDirector: {
        config: {
          promptVersion: editorial.artDirectorPromptVersion,
          llmModel: llm.model,
          llmProvider,
        },
      },
      imageGenerator: {
        config: {
          storageRoot: storage.root,
          imageProvider,
        },
      },
    });

    this.logger.log(
      `Registered agents: ${this.registry
        .list()
        .map((agent) => agent.id)
        .join(', ')}`,
    );
  }
}

@Injectable()
export class WorkerConsumersService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WorkerConsumersService.name);
  private collectWorker!: ReturnType<typeof createWorker<CollectJobPayload>>;
  private knowledgeWorker!: ReturnType<typeof createWorker<KnowledgeJobPayload>>;

  constructor(
    private readonly configService: ConfigService<WorkersRootConfig, true>,
    private readonly agentRuntimeService: AgentRuntimeService,
    private readonly executionRepository: ExecutionRepository,
  ) {}

  onModuleInit(): void {
    const redis = this.configService.get('redis', { infer: true });

    this.collectWorker = createWorker<CollectJobPayload>(
      BAOS_QUEUE_NAMES.COLLECT,
      redis.url,
      async (job) => {
        const payload = job.data;
        const input = collectFormula1InputSchema.parse({
          source: 'formula1',
          limit: payload.options?.limit,
          formula1: payload.options?.formula1,
        });
        await this.runExecution(payload.executionId, payload.organizationId, COLLECT_FORMULA1_AGENT_ID, input);
      },
    );

    this.knowledgeWorker = createWorker<KnowledgeJobPayload>(
      BAOS_QUEUE_NAMES.KNOWLEDGE,
      redis.url,
      async (job) => {
        const payload = job.data;
        const input = knowledgeExtractionInputSchema.parse({
          contentItemId: payload.contentItemId,
          rawContentId: payload.rawContentId,
          targetLanguage: payload.targetLanguage,
          processingVersion: payload.processingVersion,
          force: payload.force,
        });
        await this.runExecution(
          payload.executionId,
          payload.organizationId,
          KNOWLEDGE_EXTRACTOR_AGENT_ID,
          input,
        );
      },
    );

    this.collectWorker.on('failed', (job, error) => {
      this.logger.error(`Collect job failed: ${job?.id}`, error.stack);
    });
    this.knowledgeWorker.on('failed', (job, error) => {
      this.logger.error(`Knowledge job failed: ${job?.id}`, error.stack);
    });

    this.logger.log('BullMQ workers started: collect, knowledge');
  }

  private async runExecution(
    executionId: string,
    organizationId: string,
    agentId: string,
    input: unknown,
  ): Promise<void> {
    const execution = await this.executionRepository.findById(executionId);
    const step = execution?.steps[0];

    await this.executionRepository.markRunning(executionId);
    if (step) {
      await this.executionRepository.markStepRunning(step.id);
    }

    try {
      const result = await this.agentRuntimeService.runtime.execute(agentId, input, {
        organizationId: asOrganizationId(organizationId),
        executionId,
        trigger: 'worker',
      });

      if (step) {
        await this.executionRepository.markStepCompleted(
          step.id,
          result.output as Record<string, unknown>,
        );
      }
      await this.executionRepository.markCompleted(
        executionId,
        result.output as Record<string, unknown>,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Worker job failed';
      if (step) {
        await this.executionRepository.markStepFailed(step.id, message);
      }
      await this.executionRepository.markFailed(executionId, message);
      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.collectWorker?.close();
    await this.knowledgeWorker?.close();
  }
}
