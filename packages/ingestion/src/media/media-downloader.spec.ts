import { mkdtemp, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MediaDownloader } from './media-downloader';

describe('MediaDownloader', () => {
  let tempDir = '';

  afterEach(async () => {
    vi.unstubAllGlobals();
  });

  it('downloads image, computes hash and stores under source/contentItemId', async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'baos-media-'));
    const imageBytes = Buffer.from('fake-image-content');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(imageBytes, {
          status: 200,
          headers: { 'content-type': 'image/jpeg' },
        }),
      ),
    );

    const downloader = new MediaDownloader({ storageRoot: tempDir });
    const assets = await downloader.downloadImages({
      source: 'formula1',
      contentItemId: 'content-123',
      images: [
        {
          url: 'https://media.formula1.com/image/upload/test.jpg',
          alt: 'Test image',
          position: 0,
        },
      ],
    });

    expect(assets).toHaveLength(1);
    expect(assets[0]?.localPath).toMatch(/^media\/formula1\/content-123\/.+\.jpg$/);
    expect(assets[0]?.contentHash).toHaveLength(64);

    const filePath = join(tempDir, assets[0]!.localPath);
    const saved = await readFile(filePath);
    expect(saved.equals(imageBytes)).toBe(true);
  });

  it('continues when one image fails', async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'baos-media-'));
    const fetchMock = vi.fn();
    fetchMock.mockRejectedValueOnce(new Error('network error')).mockResolvedValueOnce(
      new Response(Buffer.from('ok'), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const downloader = new MediaDownloader({ storageRoot: tempDir });
    const assets = await downloader.downloadImages({
      source: 'formula1',
      contentItemId: 'content-456',
      images: [
        { url: 'https://media.formula1.com/image/upload/fail.png', position: 0 },
        { url: 'https://media.formula1.com/image/upload/ok.png', position: 1 },
      ],
    });

    expect(assets).toHaveLength(1);
    expect(assets[0]?.position).toBe(1);
  });
});
