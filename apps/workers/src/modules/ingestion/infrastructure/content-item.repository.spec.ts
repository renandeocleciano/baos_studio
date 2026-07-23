import { describe, expect, it, vi } from 'vitest';
import { ContentItemRepository } from './content-item.repository';

describe('ContentItemRepository', () => {
  it('persists normalized content items', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'content-1' });
    const repository = new ContentItemRepository({ contentItem: { create } } as never);

    const result = await repository.create({
      organizationId: 'org-1',
      rawContentId: 'raw-1',
      contentItem: {
        source: 'formula1',
        sourceUrl: 'https://www.formula1.com/en/latest/article/test.1.html',
        contentType: 'ARTICLE',
        title: 'Title',
        summary: 'Summary',
        body: 'Body',
        publishedAt: new Date('2025-06-28T10:00:00.000Z'),
        language: 'en',
        author: 'Formula 1',
        images: [],
        videos: [],
        tags: [],
        entities: [],
        references: [],
        metadata: {},
        contentHash: 'abc123',
      },
    });

    expect(result.id).toBe('content-1');
    expect(create).toHaveBeenCalledOnce();
  });
});
