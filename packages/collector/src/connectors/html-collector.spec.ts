import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { HtmlCollector } from './html-collector';

describe('HtmlCollector', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetches HTML and maps to RawContent', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response('<html><body>News</body></html>', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      }),
    );

    const connector = new HtmlCollector();
    const result = await connector.fetchPage({ url: 'https://example.com/news' });
    const rawContent = connector.toRawContent('formula1', result);

    expect(result.html).toContain('News');
    expect(rawContent.mimeType).toBe('html');
    expect(rawContent.source).toBe('formula1');
    expect(rawContent.sourceUrl).toBe('https://example.com/news');
  });
});
