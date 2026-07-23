import type { RawContent } from '@baos/ingestion';
import { DEFAULT_USER_AGENT, headersToRecord } from './http-utils';

export interface HtmlFetchRequest {
  url: string;
  headers?: Record<string, string>;
}

export interface HtmlFetchResult {
  url: string;
  html: string;
  headers: Record<string, string>;
}

export interface HtmlCollectorConfig {
  userAgent?: string;
  defaultHeaders?: Record<string, string>;
}

export class HtmlCollector {
  constructor(private readonly config?: HtmlCollectorConfig) {}

  async fetchPage(request: HtmlFetchRequest): Promise<HtmlFetchResult> {
    const response = await fetch(request.url, {
      headers: {
        'User-Agent': this.config?.userAgent ?? DEFAULT_USER_AGENT,
        Accept: 'text/html,application/xhtml+xml',
        ...this.config?.defaultHeaders,
        ...request.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`HTML request failed with status ${response.status} for ${request.url}`);
    }

    return {
      url: request.url,
      html: await response.text(),
      headers: headersToRecord(response.headers),
    };
  }

  toRawContent(source: string, result: HtmlFetchResult): RawContent {
    return {
      source,
      sourceUrl: result.url,
      mimeType: 'html',
      payload: result.html,
      headers: result.headers,
      fetchedAt: new Date(),
    };
  }

  /** @deprecated Use toRawContent */
  toRawNews(source: string, result: HtmlFetchResult): RawContent {
    return this.toRawContent(source, result);
  }
}
