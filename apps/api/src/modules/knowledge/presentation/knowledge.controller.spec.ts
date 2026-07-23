import { describe, expect, it, vi } from 'vitest';
import { KnowledgeController } from './knowledge.controller';

describe('KnowledgeController', () => {
  it('delegates list to ListKnowledgeService', async () => {
    const list = vi.fn().mockResolvedValue([{ id: 'knowledge-1' }]);
    const controller = new KnowledgeController(
      { list } as never,
      { getById: vi.fn() } as never,
      { enqueue: vi.fn() } as never,
    );

    const result = await controller.list({ limit: 10 });

    expect(list).toHaveBeenCalledWith(10);
    expect(result).toEqual([{ id: 'knowledge-1' }]);
  });

  it('delegates getById to GetKnowledgeService', async () => {
    const getById = vi.fn().mockResolvedValue({ id: 'knowledge-1' });
    const controller = new KnowledgeController(
      { list: vi.fn() } as never,
      { getById } as never,
      { enqueue: vi.fn() } as never,
    );

    const result = await controller.getById('knowledge-1');

    expect(getById).toHaveBeenCalledWith('knowledge-1');
    expect(result).toEqual({ id: 'knowledge-1' });
  });

  it('delegates extract with force flag to ExtractKnowledgeService enqueue', async () => {
    const enqueue = vi.fn().mockResolvedValue({ executionId: 'exec-1', status: 'queued' });
    const controller = new KnowledgeController(
      { list: vi.fn() } as never,
      { getById: vi.fn() } as never,
      { enqueue } as never,
    );

    await controller.extract({ contentItemId: 'content-1' }, { force: true });

    expect(enqueue).toHaveBeenCalledWith({ contentItemId: 'content-1' }, { force: true });
  });
});
