import { describe, expect, it, vi } from 'vitest';
import { EditorialKnowledgeRepository } from './editorial-knowledge.repository';

describe('EditorialKnowledgeRepository', () => {
  it('creates a pending editorial knowledge record', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 'knowledge-1',
      organizationId: 'org-1',
      contentItemId: 'content-1',
      rawContentId: 'raw-1',
      processingStatus: 'pending',
    });
    const repository = new EditorialKnowledgeRepository({
      editorialKnowledge: { create },
    } as never);

    const result = await repository.createPending({
      organizationId: 'org-1',
      contentItemId: 'content-1',
      rawContentId: 'raw-1',
      processingVersion: 'v1',
    });

    expect(result.id).toBe('knowledge-1');
    expect(create).toHaveBeenCalled();
  });

  it('persists completed knowledge with LLM metadata', async () => {
    const update = vi.fn().mockResolvedValue({ id: 'knowledge-1', processingStatus: 'completed' });
    const repository = new EditorialKnowledgeRepository({
      editorialKnowledge: { update },
    } as never);

    await repository.saveCompleted('knowledge-1', {
      sourceLanguage: 'en',
      targetLanguage: 'pt-BR',
      translatedTitle: 'Título',
      translatedSummary: 'Resumo',
      translatedBody: 'Corpo',
      facts: [],
      entities: [],
      relationships: [],
      events: [],
      people: [],
      organizations: [],
      locations: [],
      products: [],
      topics: [],
      concepts: [],
      keywords: [],
      timeline: [],
      references: [],
      citations: [],
      knowledgeQuality: 'high',
      technicalDepth: 'medium',
      historicalRelevance: 'low',
      confidenceScore: 0.9,
      llmProvider: 'openai',
      llmModel: 'gpt-4o-mini',
      promptVersion: '1.0.0',
      processingVersion: 'v1',
      metadata: { processingTimeMs: 1200, usage: { totalTokens: 100 } },
    });

    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'knowledge-1' },
        data: expect.objectContaining({
          processingStatus: 'completed',
          targetLanguage: 'pt-BR',
          llmProvider: 'openai',
        }),
      }),
    );
  });

  it('falls back to latest completed when exact processingVersion is missing', async () => {
    const findFirst = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'knowledge-versioned', processingStatus: 'completed' });
    const repository = new EditorialKnowledgeRepository({
      editorialKnowledge: { findFirst },
    } as never);

    const result = await repository.findLatestCompleted('org-1', 'content-1', 'v1');

    expect(result?.id).toBe('knowledge-versioned');
    expect(findFirst).toHaveBeenCalledTimes(2);
  });

  it('marks failed knowledge with error message', async () => {
    const update = vi.fn().mockResolvedValue({ id: 'knowledge-1', processingStatus: 'failed' });
    const repository = new EditorialKnowledgeRepository({
      editorialKnowledge: { update },
    } as never);

    await repository.markFailed('knowledge-1', 'LLM unavailable');

    expect(update).toHaveBeenCalledWith({
      where: { id: 'knowledge-1' },
      data: {
        processingStatus: 'failed',
        processingError: 'LLM unavailable',
      },
    });
  });
});
