import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { extractFormula1ArticleUrls } from './extract-article-urls';
import { Formula1Collector } from './formula1.collector';

const fixturesDir = join(__dirname, 'fixtures');
const latestPage = readFileSync(join(fixturesDir, 'latest-page.html'), 'utf-8');
const emptyPage = '<html><body><main>No articles</main></body></html>';

describe('extractFormula1ArticleUrls', () => {
  it('extracts unique article URLs from latest page HTML', () => {
    const urls = extractFormula1ArticleUrls(latestPage, 10);

    expect(urls).toEqual([
      'https://www.formula1.com/en/latest/article/test-headline.abc123',
      'https://www.formula1.com/en/latest/article/another-story.def456',
    ]);
  });

  it('returns all URLs when limit is zero', () => {
    const urls = extractFormula1ArticleUrls(latestPage, 0);

    expect(urls).toHaveLength(2);
  });
});

describe('Formula1Collector', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses HtmlCollector to download listing and article pages', async () => {
    const articleHtml = readFileSync(join(fixturesDir, 'article-page.html'), 'utf-8');
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(
        new Response(latestPage, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(articleHtml, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      );

    const collector = new Formula1Collector();
    const logger = { info: vi.fn(), error: vi.fn() };

    const result = await collector.collect({ logger, limit: 1 });

    expect(result).toHaveLength(1);
    expect(result[0]?.source).toBe('formula1');
    expect(result[0]?.mimeType).toBe('html');
    expect(result[0]?.sourceUrl).toBe(
      'https://www.formula1.com/en/latest/article/test-headline.abc123',
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/en/latest?page=1');
  });

  it('iterates listing pages when pagination range is configured', async () => {
    const articleHtml = readFileSync(join(fixturesDir, 'article-page.html'), 'utf-8');
    const pageTwo = `
      <a href="/en/latest/article/third-story.ghi789">Third</a>
    `;
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(
        new Response(latestPage, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(articleHtml, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(pageTwo, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(articleHtml, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      );

    const collector = new Formula1Collector({
      pagination: { startPage: 1, endPage: 2, delayBetweenPagesMs: 0 },
    });
    const logger = { info: vi.fn(), error: vi.fn() };

    const result = await collector.collect({ logger, limit: 1 });

    expect(result).toHaveLength(2);
    expect(result[1]?.sourceUrl).toBe(
      'https://www.formula1.com/en/latest/article/third-story.ghi789',
    );
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/en/latest?page=1');
    expect(String(fetchMock.mock.calls[2]?.[0])).toContain('/en/latest?page=2');
  });

  it('stops pagination when a listing page has no new articles', async () => {
    const articleHtml = readFileSync(join(fixturesDir, 'article-page.html'), 'utf-8');
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(
        new Response(latestPage, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(articleHtml, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(articleHtml, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(emptyPage, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      );

    const collector = new Formula1Collector({
      pagination: { startPage: 1, endPage: 5, stopOnEmptyPage: true },
    });
    const logger = { info: vi.fn(), error: vi.fn() };

    const result = await collector.collect({ logger, limit: 0 });

    expect(result).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(logger.info).toHaveBeenCalledWith(
      'Stopping Formula1 pagination — no new articles on page',
      expect.objectContaining({ page: 2 }),
    );
  });

  it('continues when a single article download fails', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(
        new Response(latestPage, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      )
      .mockRejectedValueOnce(new Error('network error'));

    const collector = new Formula1Collector();
    const logger = { info: vi.fn(), error: vi.fn() };

    const result = await collector.collect({ logger, limit: 1 });

    expect(result).toHaveLength(0);
    expect(logger.error).toHaveBeenCalled();
  });
});
