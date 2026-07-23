import { describe, expect, it } from 'vitest';
import {
  Formula1Normalizer,
  IngestionPipeline,
  type IngestionPersistencePort,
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
    const sourceUrls = new Set(
      this.contentItems.map((item) => `${item.contentItem.source}::${item.contentItem.sourceUrl}`),
    );
    const contentHashes = new Set([
      ...this.rawContents.map((item) => item.contentHash),
      ...this.contentItems.map((item) => item.contentItem.contentHash),
    ]);

    return { sourceUrls, contentHashes };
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
    </head>
    <body><article><p>Pipeline body</p></article></body>
  </html>
`;

describe('IngestionPipeline', () => {
  it('runs collector → normalizer → persistence', async () => {
    const persistence = new InMemoryPersistence();
    const rawContent: RawContent = {
      source: 'formula1',
      sourceUrl: 'https://www.formula1.com/en/latest/article/pipeline.abc123',
      mimeType: 'html',
      payload: articleHtml,
      fetchedAt: new Date(),
    };
    const pipeline = new IngestionPipeline(
      new TestCollector([rawContent]),
      new Formula1Normalizer(),
      persistence,
      { info: () => undefined, error: () => undefined },
    );

    const result = await pipeline.run('org-1');

    expect(result.created).toBe(1);
    expect(persistence.rawContents).toHaveLength(1);
    expect(persistence.contentItems).toHaveLength(1);
    expect(persistence.contentItems[0]?.contentItem.title).toBe('Pipeline headline');
  });

  it('skips duplicates on second run', async () => {
    const persistence = new InMemoryPersistence();
    const rawContent: RawContent = {
      source: 'formula1',
      sourceUrl: 'https://www.formula1.com/en/latest/article/pipeline.abc123',
      mimeType: 'html',
      payload: articleHtml,
      fetchedAt: new Date(),
    };
    const pipeline = new IngestionPipeline(
      new TestCollector([rawContent]),
      new Formula1Normalizer(),
      persistence,
      { info: () => undefined, error: () => undefined },
    );

    await pipeline.run('org-1');
    const second = await pipeline.run('org-1');

    expect(second.skipped).toBe(1);
    expect(second.created).toBe(0);
  });
});
