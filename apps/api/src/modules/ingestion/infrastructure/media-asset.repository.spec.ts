import { describe, expect, it, vi } from 'vitest';
import { MediaAssetRepository } from './media-asset.repository';

describe('MediaAssetRepository', () => {
  it('persists media assets linked to a content item', async () => {
    const createMany = vi.fn().mockResolvedValue({ count: 1 });
    const repository = new MediaAssetRepository({ mediaAsset: { createMany } } as never);

    const result = await repository.createMany({
      organizationId: 'org-1',
      contentItemId: 'content-1',
      assets: [
        {
          sourceUrl: 'https://media.formula1.com/image/upload/test.webp',
          localPath: 'media/formula1/content-1/abc.webp',
          contentHash: 'abc',
          fileName: 'abc.webp',
          mimeType: 'image/webp',
          position: 0,
        },
      ],
    });

    expect(result.created).toBe(1);
    expect(createMany).toHaveBeenCalledOnce();
  });
});
