import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  completeJson,
  estimateLlmCostUsd,
  KNOWLEDGE_TARGET_LANGUAGE,
  parseJsonResponse,
  type LlmProvider,
} from '@baos/llm-gateway';
import type { RootConfig } from '../../../config/configuration';
import { ContentItemRepository } from '../../ingestion/infrastructure/content-item.repository';
import {
  assertNoEditorialDecisions,
  validateKnowledgeExtractionOutput,
} from '../domain/knowledge-extraction.schema';
import {
  buildKnowledgeExtractionSystemPrompt,
  buildKnowledgeExtractionUserPrompt,
} from '../domain/knowledge-extraction.prompt';
import type {
  KnowledgeExtractionAgentPort,
  KnowledgeExtractionInput,
  KnowledgeExtractionResult,
} from '../domain/knowledge-extraction.agent.port';
import { EditorialKnowledgeRepository } from '../infrastructure/editorial-knowledge.repository';
import { KnowledgeExtractionLogger } from './knowledge-extraction.logger';
import { LLM_PROVIDER } from './llm-provider.token';

@Injectable()
export class KnowledgeExtractionAgent implements KnowledgeExtractionAgentPort {
  private readonly logger = new Logger(KnowledgeExtractionAgent.name);
  private readonly extractionLogger = new KnowledgeExtractionLogger();

  constructor(
    private readonly configService: ConfigService<RootConfig, true>,
    private readonly contentItemRepository: ContentItemRepository,
    private readonly editorialKnowledgeRepository: EditorialKnowledgeRepository,
    @Inject(LLM_PROVIDER) private readonly llmProvider: LlmProvider,
  ) {}

  async extract(input: KnowledgeExtractionInput): Promise<KnowledgeExtractionResult> {
    const knowledge = this.configService.get('knowledge', { infer: true });
    const llm = this.configService.get('llm', { infer: true });
    const processingVersion = input.processingVersion ?? knowledge.processingVersion;
    const startedAt = Date.now();

    const contentItem = await this.contentItemRepository.findById(input.contentItemId);
    if (!contentItem) {
      throw new Error(`ContentItem not found: ${input.contentItemId}`);
    }

    const record = await this.editorialKnowledgeRepository.createPending({
      organizationId: input.organizationId,
      contentItemId: input.contentItemId,
      rawContentId: input.rawContentId ?? contentItem.rawContentId,
      processingVersion,
      metadata: {
        promptVersion: knowledge.promptVersion,
      },
    });

    this.extractionLogger.info('Knowledge Extraction Started', {
      organizationId: input.organizationId,
      contentItemId: input.contentItemId,
      rawContentId: record.rawContentId,
      knowledgeId: record.id,
      processingVersion,
    });

    try {
      await this.editorialKnowledgeRepository.markProcessing(record.id);

      const llmResponse = await completeJson(this.llmProvider, {
        model: llm.model,
        temperature: 0.2,
        maxTokens: 4096,
        messages: [
          {
            role: 'system',
            content: buildKnowledgeExtractionSystemPrompt(knowledge.promptVersion),
          },
          {
            role: 'user',
            content: buildKnowledgeExtractionUserPrompt({
              title: contentItem.title,
              summary: contentItem.summary,
              body: contentItem.body,
              language: contentItem.language,
              source: contentItem.source,
              sourceUrl: contentItem.sourceUrl,
              contentType: contentItem.contentType,
              author: contentItem.author,
              tags: contentItem.tags,
              references: contentItem.references,
            }),
          },
        ],
      });

      const parsed = parseJsonResponse<unknown>(llmResponse.content);
      const validated = validateKnowledgeExtractionOutput(parsed);
      assertNoEditorialDecisions(validated);

      this.extractionLogger.info('Language detected', {
        knowledgeId: record.id,
        contentItemId: input.contentItemId,
        sourceLanguage: validated.sourceLanguage,
        targetLanguage: validated.targetLanguage,
      });

      this.extractionLogger.info('Model utilized', {
        knowledgeId: record.id,
        provider: llmResponse.provider,
        model: llmResponse.model,
      });

      const processingTimeMs = Date.now() - startedAt;
      const estimatedCostUsd = estimateLlmCostUsd(llmResponse.provider, llmResponse.usage ?? {});

      await this.editorialKnowledgeRepository.saveCompleted(record.id, {
        sourceLanguage: validated.sourceLanguage,
        targetLanguage: validated.targetLanguage ?? KNOWLEDGE_TARGET_LANGUAGE,
        translatedTitle: validated.translatedTitle,
        translatedSummary: validated.translatedSummary,
        translatedBody: validated.translatedBody,
        facts: validated.facts,
        entities: validated.entities,
        relationships: validated.relationships,
        events: validated.events,
        people: validated.people,
        organizations: validated.organizations,
        locations: validated.locations,
        products: validated.products,
        topics: validated.topics,
        concepts: validated.concepts,
        keywords: validated.keywords,
        timeline: validated.timeline,
        references: validated.references,
        citations: validated.citations,
        knowledgeQuality: validated.knowledgeQuality,
        technicalDepth: validated.technicalDepth,
        historicalRelevance: validated.historicalRelevance,
        confidenceScore: validated.confidenceScore,
        llmProvider: llmResponse.provider,
        llmModel: llmResponse.model,
        promptVersion: knowledge.promptVersion,
        processingVersion,
        metadata: {
          processingTimeMs,
          usage: llmResponse.usage,
          estimatedCostUsd,
        },
      });

      this.extractionLogger.info('Knowledge Extraction Finished', {
        organizationId: input.organizationId,
        contentItemId: input.contentItemId,
        knowledgeId: record.id,
        processingVersion,
        processingTimeMs,
        tokens: llmResponse.usage?.totalTokens,
      });

      return {
        knowledgeId: record.id,
        processingStatus: 'completed',
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown extraction error';

      await this.editorialKnowledgeRepository.markFailed(record.id, message);

      this.extractionLogger.error('Knowledge Extraction Failed', {
        organizationId: input.organizationId,
        contentItemId: input.contentItemId,
        knowledgeId: record.id,
        processingVersion,
        error: message,
      });

      this.logger.error(message, error instanceof Error ? error.stack : undefined);

      return {
        knowledgeId: record.id,
        processingStatus: 'failed',
        error: message,
      };
    }
  }
}
