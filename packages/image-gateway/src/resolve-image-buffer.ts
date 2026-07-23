import type { ProviderResponseType } from './image-provider';
import { summarizeDownloadResponse } from './safe-response-log';

export function decodeBase64Image(value: string): Buffer {
  const normalized = value.trim();
  const dataUriMatch = /^data:image\/[a-zA-Z0-9.+-]+;base64,(.+)$/s.exec(normalized);
  const payload = dataUriMatch?.[1] ?? normalized;

  if (!/^[A-Za-z0-9+/=\s]+$/.test(payload)) {
    throw new Error('Provider returned invalid base64 image payload');
  }

  const buffer = Buffer.from(payload.replace(/\s+/g, ''), 'base64');
  if (buffer.length === 0) {
    throw new Error('Provider returned empty base64 image payload');
  }

  return buffer;
}

export async function downloadImageFromUrl(
  url: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ buffer: Buffer; safeResponseSummary: Record<string, unknown> }> {
  const response = await fetchImpl(url, {
    headers: { Accept: 'image/*' },
  });

  const safeResponseSummary = summarizeDownloadResponse({
    status: response.status,
    contentType: response.headers.get('content-type'),
    contentLength: response.headers.get('content-length'),
    url,
  });

  if (!response.ok) {
    throw new Error(`Image download failed with status ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (buffer.length === 0) {
    throw new Error('Image download returned empty body');
  }

  return { buffer, safeResponseSummary };
}

export interface ResolvedProviderImage {
  imageBuffer: Buffer;
  providerResponseType: ProviderResponseType;
  safeResponseSummary: Record<string, unknown>;
}

export async function resolveProviderImage(input: {
  base64?: string;
  url?: string;
  buffer?: Buffer;
  safeResponseSummary?: Record<string, unknown>;
  fetchImpl?: typeof fetch;
}): Promise<ResolvedProviderImage> {
  if (input.buffer) {
    return {
      imageBuffer: input.buffer,
      providerResponseType: 'buffer',
      safeResponseSummary: input.safeResponseSummary ?? { source: 'buffer' },
    };
  }

  if (input.base64) {
    return {
      imageBuffer: decodeBase64Image(input.base64),
      providerResponseType: 'base64',
      safeResponseSummary: {
        ...(input.safeResponseSummary ?? {}),
        base64Length: input.base64.length,
      },
    };
  }

  if (input.url) {
    const downloaded = await downloadImageFromUrl(input.url, input.fetchImpl);
    return {
      imageBuffer: downloaded.buffer,
      providerResponseType: 'url',
      safeResponseSummary: {
        ...(input.safeResponseSummary ?? {}),
        download: downloaded.safeResponseSummary,
      },
    };
  }

  throw new Error('Provider response did not include image data (url, base64, or buffer)');
}
