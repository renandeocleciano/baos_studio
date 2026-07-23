import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BAOS_QUEUE_NAMES } from '@baos/domain';
import { KNOWLEDGE_EXTRACTOR_AGENT_ID } from '@baos/agents';
import { ExtractKnowledgeService } from './extract-knowledge.service';
import type { OrganizationService } from '../../tenant/organization.service';
import type { ContentItemRepository } from '../../ingestion/infrastructure/content-item.repository';
import type { ExecutionService } from '../../execution/application/execution.service';

describe('ExtractKnowledgeService', () => {
  const organizationService = {
    findBySlug: vi.fn().mockResolvedValue({ id: 'org-1', slug: 'default' }),
  } as unknown as OrganizationService;

  const contentItemRepository = {
    findById: vi.fn(),
  } as unknown as ContentItemRepository;

  const executionService = {
    enqueue: vi.fn().mockResolvedValue({ executionId: 'exec-1', status: 'queued' }),
  } as unknown as ExecutionService;

  const configService = {
    get: vi.fn((key: string) => {
      if (key === 'ingestion') return { defaultOrganizationSlug: 'default' };
      if (key === 'knowledge') {
        return { processingVersion: 'v1', promptVersion: '1.0.0', targetLanguage: 'pt-BR' };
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
    } as never);
  });

  it('enqueues knowledge extraction execution', async () => {
    const service = new ExtractKnowledgeService(
      organizationService,
      contentItemRepository,
      executionService,
      configService,
    );

    const result = await service.enqueue({ contentItemId: 'content-1' });

    expect(result).toEqual({ executionId: 'exec-1', status: 'queued' });
    expect(executionService.enqueue).toHaveBeenCalledWith({
      organizationId: 'org-1',
      agentId: KNOWLEDGE_EXTRACTOR_AGENT_ID,
      queueName: BAOS_QUEUE_NAMES.KNOWLEDGE,
      trigger: 'api',
      input: expect.objectContaining({
        contentItemId: 'content-1',
        rawContentId: 'raw-1',
        force: false,
      }),
    });
  });

  it('passes force=true with versioned processingVersion', async () => {
    const service = new ExtractKnowledgeService(
      organizationService,
      contentItemRepository,
      executionService,
      configService,
    );

    await service.enqueue({ contentItemId: 'content-1' }, { force: true });

    expect(executionService.enqueue).toHaveBeenCalledWith(
      expect.objectContaining({
        input: expect.objectContaining({
          force: true,
          processingVersion: expect.stringMatching(/^v1-\d+$/),
        }),
      }),
    );
  });

  it('throws when content item does not exist', async () => {
    vi.mocked(contentItemRepository.findById).mockResolvedValue(null);

    const service = new ExtractKnowledgeService(
      organizationService,
      contentItemRepository,
      executionService,
      configService,
    );

    await expect(service.enqueue({ contentItemId: 'missing' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
