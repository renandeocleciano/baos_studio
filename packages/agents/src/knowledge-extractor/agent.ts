import type { AgentDefinition, AgentRunContext } from '@baos/agent-runtime';
import {
  completeJson,
  estimateLlmCostUsd,
  KNOWLEDGE_TARGET_LANGUAGE,
  parseJsonResponse,
  type LlmProvider,
} from '@baos/llm-gateway';
import { asOrganizationId } from '@baos/shared';
import {
  assertNoEditorialDecisions,
  knowledgeExtractionInputSchema,
  knowledgeExtractionOutputSchema,
  validateKnowledgeExtractionLlmOutput,
  type KnowledgeExtractionInput,
  type KnowledgeExtractionOutput,
} from './schema';
import {
  buildKnowledgeExtractionSystemPrompt,
  buildKnowledgeExtractionUserPrompt,
} from './prompt';

export const KNOWLEDGE_EXTRACTOR_AGENT_ID = 'knowledge.extractor.v1';

export interface ContentItemSnapshot {
  id: string;
  organizationId: string;
  rawContentId: string;
  title: string;
  summary: string | null;
  body: string;
  language: string;
  source: string;
  sourceUrl: string;
  contentType: string;
  author: string | null;
  tags: unknown;
  references: unknown;
}

export interface KnowledgeExtractorPorts {
  findContentItem: (id: string) => Promise<ContentItemSnapshot | null>;
  findLatestCompleted: (
    organizationId: string,
    contentItemId: string,
    processingVersion: string,
  ) => Promise<{ id: string } | null>;
  createPending: (input: {
    organizationId: string;
    contentItemId: string;
    rawContentId: string;
    processingVersion: string;
    metadata?: Record<string, unknown>;
  }) => Promise<{ id: string; rawContentId: string }>;
  markProcessing: (knowledgeId: string) => Promise<void>;
  saveCompleted: (
    knowledgeId: string,
    data: Record<string, unknown>,
  ) => Promise<void>;
  markFailed: (knowledgeId: string, error: string) => Promise<void>;
  onArtifact?: (artifact: {
    executionId?: string;
    stepId?: string;
    artifactType: 'prompt' | 'response' | 'json' | 'tokens' | 'cost' | 'log';
    label?: string;
    content?: unknown;
    textContent?: string;
    metadata?: Record<string, unknown>;
  }) => Promise<void>;
}

export interface KnowledgeExtractorConfig {
  promptVersion: string;
  processingVersion: string;
  targetLanguage: string;
  llmModel: string;
  llmProvider: LlmProvider;
}

export function createKnowledgeExtractorAgent(
  ports: KnowledgeExtractorPorts,
  config: KnowledgeExtractorConfig,
): AgentDefinition<KnowledgeExtractionInput, KnowledgeExtractionOutput> {
  return {
    id: KNOWLEDGE_EXTRACTOR_AGENT_ID,
    name: 'Knowledge Extraction Agent',
    version: '1.0.0',
    capability: 'knowledge',
    description: 'Extracts structured knowledge from content items via LLM. Staging output only.',
    implementation: 'llm',
    inputSchema: knowledgeExtractionInputSchema,
    outputSchema: knowledgeExtractionOutputSchema,
    metadata: {
      tags: ['knowledge', 'extraction', 'llm'],
    },
    execute: async (input, context) =>
      executeKnowledgeExtraction(input, context, ports, config),
  };
}

async function executeKnowledgeExtraction(
  input: KnowledgeExtractionInput,
  context: AgentRunContext,
  ports: KnowledgeExtractorPorts,
  config: KnowledgeExtractorConfig,
): Promise<KnowledgeExtractionOutput> {
  const organizationId = context.organizationId;
  const processingVersion = input.processingVersion ?? config.processingVersion;
  const startedAt = Date.now();

  const contentItem = await ports.findContentItem(input.contentItemId);
  if (!contentItem || contentItem.organizationId !== organizationId) {
    throw new Error(`ContentItem not found: ${input.contentItemId}`);
  }

  const existing = await ports.findLatestCompleted(
    organizationId,
    input.contentItemId,
    config.processingVersion,
  );
  if (existing && !input.force) {
    return {
      knowledgeId: existing.id,
      processingStatus: 'skipped',
      skipped: true,
    };
  }

  const record = await ports.createPending({
    organizationId,
    contentItemId: input.contentItemId,
    rawContentId: input.rawContentId ?? contentItem.rawContentId,
    processingVersion,
    metadata: { promptVersion: config.promptVersion },
  });

  try {
    await ports.markProcessing(record.id);

    const systemPrompt = buildKnowledgeExtractionSystemPrompt(config.promptVersion);
    const userPrompt = buildKnowledgeExtractionUserPrompt({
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
    });

    await ports.onArtifact?.({
      executionId: context.executionId,
      artifactType: 'prompt',
      label: 'knowledge-extraction-system',
      textContent: systemPrompt,
    });
    await ports.onArtifact?.({
      executionId: context.executionId,
      artifactType: 'prompt',
      label: 'knowledge-extraction-user',
      textContent: userPrompt,
    });

    const llmResponse = await callKnowledgeExtractionLlm(
      config,
      systemPrompt,
      userPrompt,
      ports,
      context,
    );

    const validated = llmResponse.parsed;
    assertNoEditorialDecisions(validated);

    const processingTimeMs = Date.now() - startedAt;
    const estimatedCostUsd = estimateLlmCostUsd(
      llmResponse.response.provider,
      llmResponse.response.usage ?? {},
    );

    await ports.saveCompleted(record.id, {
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
      llmProvider: llmResponse.response.provider,
      llmModel: llmResponse.response.model,
      promptVersion: config.promptVersion,
      processingVersion,
      metadata: {
        processingTimeMs,
        usage: llmResponse.response.usage,
        estimatedCostUsd,
      },
    });

    await ports.onArtifact?.({
      executionId: context.executionId,
      artifactType: 'tokens',
      content: llmResponse.response.usage,
    });
    await ports.onArtifact?.({
      executionId: context.executionId,
      artifactType: 'cost',
      content: { estimatedCostUsd },
    });
    await ports.onArtifact?.({
      executionId: context.executionId,
      artifactType: 'json',
      label: 'knowledge-extraction-output',
      content: validated,
    });

    return {
      knowledgeId: record.id,
      processingStatus: 'completed',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown extraction error';
    await ports.markFailed(record.id, message);

    await ports.onArtifact?.({
      executionId: context.executionId,
      artifactType: 'log',
      label: 'knowledge-extraction-error',
      textContent: message,
    });

    return {
      knowledgeId: record.id,
      processingStatus: 'failed',
      error: message,
    };
  }
}

export function knowledgeExtractorContext(organizationId: string, executionId?: string) {
  return {
    organizationId: asOrganizationId(organizationId),
    executionId,
    trigger: 'worker' as const,
  };
}

const KNOWLEDGE_EXTRACTION_MAX_TOKENS = 16_384;

async function callKnowledgeExtractionLlm(
  config: KnowledgeExtractorConfig,
  systemPrompt: string,
  userPrompt: string,
  ports: KnowledgeExtractorPorts,
  context: AgentRunContext,
): Promise<{ parsed: ReturnType<typeof validateKnowledgeExtractionLlmOutput>; response: Awaited<ReturnType<typeof completeJson>> }> {
  const messages = [
    { role: 'system' as const, content: systemPrompt },
    { role: 'user' as const, content: userPrompt },
  ];

  let lastError: Error | undefined;
  let lastResponse: Awaited<ReturnType<typeof completeJson>> | undefined;

  for (let attempt = 1; attempt <= 2; attempt++) {
    const llmResponse = await completeJson(config.llmProvider, {
      model: config.llmModel,
      temperature: attempt === 1 ? 0.2 : 0.1,
      maxTokens: KNOWLEDGE_EXTRACTION_MAX_TOKENS,
      messages:
        attempt === 1
          ? messages
          : [
              ...messages,
              {
                role: 'user' as const,
                content:
                  'Your previous response was invalid or truncated JSON. Return ONE complete valid JSON object only. Keep translatedBody under 2000 characters.',
              },
            ],
    });

    lastResponse = llmResponse;

    await ports.onArtifact?.({
      executionId: context.executionId,
      artifactType: 'response',
      label: attempt === 1 ? 'knowledge-extraction-llm' : 'knowledge-extraction-llm-retry',
      textContent: llmResponse.content,
      metadata: {
        provider: llmResponse.provider,
        model: llmResponse.model,
        usage: llmResponse.usage,
        attempt,
      },
    });

    try {
      const parsed = validateKnowledgeExtractionLlmOutput(
        parseJsonResponse<unknown>(llmResponse.content),
      );
      return { parsed, response: llmResponse };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt === 2) break;
    }
  }

  throw lastError ?? new Error('Knowledge extraction LLM failed');
}
