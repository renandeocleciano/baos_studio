import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AgentRegistry, AgentRuntime } from '@baos/agent-runtime';
import { registerPlatformAgents } from '@baos/agents';
import {
  createCollectFormula1Ports,
  createPrismaKnowledgeExtractorPorts,
  createEditorialKnowledgePorts,
} from '@baos/agent-adapters';
import { createLlmProvider } from '@baos/llm-gateway';
import { createImageProvider } from '@baos/image-gateway';
import type { ImageGenerationProvider } from '@baos/image-gateway';
import { PrismaService } from '@baos/database';
import type { RootConfig } from '../../../config/configuration';
import { IngestionSourceFactory } from '../../ingestion/application/ingestion-source.factory';
import { IngestionPersistenceAdapter } from '../../ingestion/infrastructure/ingestion-persistence.adapter';
import { ExecutionRepository } from '../../execution/infrastructure/execution.repository';

@Injectable()
export class AgentBootstrapService implements OnModuleInit {
  private readonly logger = new Logger(AgentBootstrapService.name);
  private imageProvider!: ImageGenerationProvider;

  constructor(
    private readonly registry: AgentRegistry,
    private readonly runtime: AgentRuntime,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<RootConfig, true>,
    private readonly ingestionSourceFactory: IngestionSourceFactory,
    private readonly ingestionPersistenceAdapter: IngestionPersistenceAdapter,
    private readonly executionRepository: ExecutionRepository,
  ) {}

  onModuleInit(): void {
    const llm = this.configService.get('llm', { infer: true });
    const knowledge = this.configService.get('knowledge', { infer: true });
    const editorial = this.configService.get('editorial', { infer: true });
    const image = this.configService.get('image', { infer: true });
    const storage = this.configService.get('storage', { infer: true });

    const llmProvider = createLlmProvider({
      provider: llm.provider,
      model: llm.model,
      openaiApiKey: llm.openaiApiKey,
      anthropicApiKey: llm.anthropicApiKey,
      geminiApiKey: llm.geminiApiKey,
    });

    const imageProvider = createImageProvider({
      provider: image.provider,
      model: image.model,
      openaiApiKey: image.openaiApiKey,
    });
    this.imageProvider = imageProvider;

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
          createPipeline: () =>
            this.ingestionSourceFactory.createPipeline(
              'formula1',
              this.ingestionPersistenceAdapter,
              {
                info: (message, context) => this.logger.log({ ...context }, message),
                error: (message, context) => this.logger.error({ ...context }, message),
              },
            ),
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
      `Registered ${this.registry.list().length} platform agents: ${this.registry
        .list()
        .map((a) => a.id)
        .join(', ')}`,
    );
  }

  getRuntime(): AgentRuntime {
    return this.runtime;
  }

  getImageProvider(): ImageGenerationProvider {
    return this.imageProvider;
  }
}
