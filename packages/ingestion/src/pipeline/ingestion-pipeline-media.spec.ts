import { describe, expect, it } from 'vitest';
import {
  Formula1Normalizer,
  IngestionPipeline,
  MediaDownloader,
  type IngestionPersistencePort,
  type MediaAssetRecord,
  type PersistContentItemInput,
  type PersistMediaAssetsInput,
  type PersistRawContentInput,
  type RawContent,
} from '../index';

class TestCollector {
  readonly source = 'formula1';

  constructor(private readonly items: RawContent[]) {}

  async collect() {
    return this.items;
  }
}

class InMemoryPersistence implements IngestionPersistencePort {
  rawContents: PersistRawContentInput[] = [];
  contentItems: PersistContentItemInput[] = [];
  mediaAssets: PersistMediaAssetsInput[] = [];

  async loadExistingKeys() {
    return {
      sourceUrls: new Set(
        this.contentItems.map(
          (item) => `${item.contentItem.source}::${item.contentItem.sourceUrl}`,
        ),
      ),
      contentHashes: new Set([
        ...this.rawContents.map((item) => item.contentHash),
        ...this.contentItems.map((item) => item.contentItem.contentHash),
      ]),
    };
  }

  async persistRawContent(input: PersistRawContentInput) {
    this.rawContents.push(input);
    return { id: `raw-${this.rawContents.length}` };
  }

  async persistContentItem(input: PersistContentItemInput) {
    this.contentItems.push(input);
    return { id: `content-${this.contentItems.length}` };
  }

  async persistMediaAssets(input: PersistMediaAssetsInput) {
    this.mediaAssets.push(input);
    return { created: input.assets.length };
  }
}

const articleHtml = `
  <html lang="en">
    <head>
      <meta property="og:title" content="Pipeline headline" />
      <meta name="description" content="Pipeline summary" />
      <meta property="og:url" content="https://www.formula1.com/en/latest/article/pipeline.abc123" />
      <meta property="og:image" content="https://media.formula1.com/image/upload/c_fill/test.webp" />
    </head>
    <body>
      <article>
        <p>Pipeline body paragraph</p>
        <img src="https://media.formula1.com/image/upload/c_fill/body.webp" alt="Body image" />
      </article>
    </body>
  </html>
`;

describe('IngestionPipeline media linking', () => {
  it('links downloaded media assets to the persisted content item', async () => {
    const persistence = new InMemoryPersistence();
    const rawContent: RawContent = {
      source: 'formula1',
      sourceUrl: 'https://www.formula1.com/en/latest/article/pipeline.abc123',
      mimeType: 'html',
      payload: articleHtml,
      fetchedAt: new Date(),
    };

    const mediaDownloader = {
      downloadImages: async (): Promise<MediaAssetRecord[]> => [
        {
          sourceUrl: 'https://media.formula1.com/image/upload/c_fill/test.webp',
          localPath: 'media/formula1/content-1/hash.webp',
          contentHash: 'hash-1',
          fileName: 'hash-1.webp',
          position: 0,
        },
      ],
    } as unknown as MediaDownloader;

    const pipeline = new IngestionPipeline(
      new TestCollector([rawContent]),
      new Formula1Normalizer(),
      persistence,
      { info: () => undefined, error: () => undefined },
      mediaDownloader,
    );

    const result = await pipeline.run('org-1');

    expect(result.created).toBe(1);
    expect(result.mediaDownloaded).toBe(1);
    expect(persistence.contentItems[0]?.rawContentId).toBe('raw-1');
    expect(persistence.mediaAssets[0]?.contentItemId).toBe('content-1');
    expect(persistence.mediaAssets[0]?.assets[0]?.localPath).toContain('media/formula1/content-1/');
  });
});
