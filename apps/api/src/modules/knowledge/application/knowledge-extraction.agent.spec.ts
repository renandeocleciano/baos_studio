import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ConfigService } from '@nestjs/config';
import type { LlmProvider } from '@baos/llm-gateway';
import { KnowledgeExtractionAgent } from './knowledge-extraction.agent';
import type { ContentItemRepository } from '../../ingestion/infrastructure/content-item.repository';
import type { EditorialKnowledgeRepository } from '../infrastructure/editorial-knowledge.repository';

const validLlmJson = JSON.stringify({
  sourceLanguage: 'en',
  targetLanguage: 'pt-BR',
  translatedTitle: 'Título',
  translatedSummary: 'Resumo',
  translatedBody: 'Corpo traduzido',
  facts: [{ statement: 'Fact', confidence: 0.8 }],
  entities: [{ name: 'Hamilton', type: 'Driver' }],
  relationships: [],
  events: [],
  people: ['Hamilton'],
  organizations: [],
  locations: [],
  products: [],
  topics: ['F1'],
  concepts: ['aerodynamics'],
  keywords: ['formula1'],
  timeline: [],
  references: [],
  citations: [],
  knowledgeQuality: 'high',
  technicalDepth: 'medium',
  historicalRelevance: 'low',
  confidenceScore: 0.9,
});

describe('KnowledgeExtractionAgent', () => {
  const contentItemRepository = {
    findById: vi.fn(),
  } as unknown as ContentItemRepository;

  const editorialKnowledgeRepository = {
    createPending: vi.fn(),
    markProcessing: vi.fn(),
    saveCompleted: vi.fn(),
    markFailed: vi.fn(),
  } as unknown as EditorialKnowledgeRepository;

  const llmProvider = {
    name: 'openai',
    complete: vi.fn(),
  } as unknown as LlmProvider;

  const configService = {
    get: vi.fn((key: string) => {
      if (key === 'knowledge') {
        return { promptVersion: '1.0.0', processingVersion: 'v1', targetLanguage: 'pt-BR' };
      }
      if (key === 'llm') {
        return { model: 'gpt-4o-mini' };
      }
      return undefined;
    }),
  } as unknown as ConfigService;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(contentItemRepository.findById).mockResolvedValue({
      id: 'content-1',
      organizationId: 'org-1',
      rawContentId: 'raw-1',
      title: 'English headline',
      summary: 'Summary',
      body: 'English body',
      language: 'en',
      source: 'formula1',
      sourceUrl: 'https://example.com/a',
      contentType: 'ARTICLE',
      author: null,
      tags: [],
      references: [],
    } as never);
    vi.mocked(editorialKnowledgeRepository.createPending).mockResolvedValue({
      id: 'knowledge-1',
      rawContentId: 'raw-1',
    } as never);
    vi.mocked(llmProvider.complete).mockResolvedValue({
      content: validLlmJson,
      model: 'gpt-4o-mini',
      provider: 'openai',
      usage: { totalTokens: 100 },
    });
  });

  it('persists completed editorial knowledge in portuguese', async () => {
    const agent = new KnowledgeExtractionAgent(
      configService,
      contentItemRepository,
      editorialKnowledgeRepository,
      llmProvider,
    );

    const result = await agent.extract({
      organizationId: 'org-1',
      contentItemId: 'content-1',
      rawContentId: 'raw-1',
    });

    expect(result.processingStatus).toBe('completed');
    expect(editorialKnowledgeRepository.saveCompleted).toHaveBeenCalledWith(
      'knowledge-1',
      expect.objectContaining({
        sourceLanguage: 'en',
        targetLanguage: 'pt-BR',
        translatedTitle: 'Título',
        llmProvider: 'openai',
      }),
    );
  });

  it('marks knowledge as failed when LLM fails', async () => {
    vi.mocked(llmProvider.complete).mockRejectedValue(new Error('LLM unavailable'));

    const agent = new KnowledgeExtractionAgent(
      configService,
      contentItemRepository,
      editorialKnowledgeRepository,
      llmProvider,
    );

    const result = await agent.extract({
      organizationId: 'org-1',
      contentItemId: 'content-1',
    });

    expect(result.processingStatus).toBe('failed');
    expect(editorialKnowledgeRepository.markFailed).toHaveBeenCalledWith(
      'knowledge-1',
      'LLM unavailable',
    );
  });
});
