import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { ApiCollector } from './api-collector';

describe('ApiCollector', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetches JSON and maps to RawContent', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ title: 'OpenF1 session' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const connector = new ApiCollector();
    const result = await connector.fetch({ url: 'https://api.openf1.org/v1/sessions' });
    const rawContent = connector.toRawContent('openf1', result);

    expect(result.mimeType).toBe('json');
    expect(rawContent.payload).toEqual({ title: 'OpenF1 session' });
    expect(rawContent.sourceUrl).toBe('https://api.openf1.org/v1/sessions');
  });
});
