import { describe, expect, it } from 'vitest';
import { EditorialKnowledgeEntity } from './editorial-knowledge.entity';

describe('EditorialKnowledgeEntity', () => {
  const baseProps = {
    id: 'knowledge-1',
    organizationId: 'org-1',
    contentItemId: 'content-1',
    rawContentId: 'raw-1',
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
    processingStatus: 'pending' as const,
    metadata: {},
    createdAt: new Date('2025-06-28T10:00:00.000Z'),
    updatedAt: new Date('2025-06-28T10:00:00.000Z'),
  };

  it('exposes id, contentItemId, and processingStatus', () => {
    const entity = new EditorialKnowledgeEntity(baseProps);

    expect(entity.id).toBe('knowledge-1');
    expect(entity.contentItemId).toBe('content-1');
    expect(entity.processingStatus).toBe('pending');
  });

  it('serializes props via toJSON', () => {
    const entity = new EditorialKnowledgeEntity(baseProps);

    expect(entity.toJSON()).toEqual(baseProps);
  });
});
