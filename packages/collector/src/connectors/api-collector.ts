import type { RawContent, RawContentMimeType } from '@baos/ingestion';
import { DEFAULT_USER_AGENT, headersToRecord } from './http-utils';

export interface ApiFetchRequest {
  url: string;
  headers?: Record<string, string>;
}

export interface ApiFetchResult {
  url: string;
  payload: string | Record<string, unknown>;
  mimeType: RawContentMimeType;
  headers: Record<string, string>;
}

export interface ApiCollectorConfig {
  userAgent?: string;
  defaultHeaders?: Record<string, string>;
}

export class ApiCollector {
  constructor(private readonly config?: ApiCollectorConfig) {}

  async fetch(request: ApiFetchRequest): Promise<ApiFetchResult> {
    const response = await fetch(request.url, {
      headers: {
        'User-Agent': this.config?.userAgent ?? DEFAULT_USER_AGENT,
        Accept: 'application/json, application/xml, text/xml, */*',
        ...this.config?.defaultHeaders,
        ...request.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status} for ${request.url}`);
    }

    const responseContentType = response.headers.get('content-type') ?? '';
    const headers = headersToRecord(response.headers);

    if (responseContentType.includes('json')) {
      return {
        url: request.url,
        payload: (await response.json()) as Record<string, unknown>,
        mimeType: 'json',
        headers,
      };
    }

    const text = await response.text();
    const mimeType = resolveTextMimeType(responseContentType, text);

    return {
      url: request.url,
      payload: text,
      mimeType,
      headers,
    };
  }

  toRawContent(source: string, result: ApiFetchResult): RawContent {
    return {
      source,
      sourceUrl: result.url,
      mimeType: result.mimeType,
      payload: result.payload,
      headers: result.headers,
      fetchedAt: new Date(),
    };
  }

  /** @deprecated Use toRawContent */
  toRawNews(source: string, result: ApiFetchResult): RawContent {
    return this.toRawContent(source, result);
  }
}

function resolveTextMimeType(
  responseContentType: string,
  body: string,
): Exclude<RawContentMimeType, 'json' | 'html'> {
  if (responseContentType.includes('rss') || body.includes('<rss')) {
    return 'rss';
  }

  if (responseContentType.includes('xml') || body.trimStart().startsWith('<?xml')) {
    return 'xml';
  }

  return 'xml';
}
