const REDACTED = '[REDACTED]';

function redactString(value: string): string {
  if (value.length <= 12) return REDACTED;
  return `${value.slice(0, 6)}…${value.slice(-4)} (${value.length} chars)`;
}

export function redactUrl(value: string): string {
  try {
    const parsed = new URL(value);
    return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
  } catch {
    return redactString(value);
  }
}

export function summarizeOpenAiImageResponse(payload: {
  created?: number;
  data?: Array<{ b64_json?: string; url?: string; revised_prompt?: string }>;
  error?: { message?: string; type?: string; code?: string };
}): Record<string, unknown> {
  const first = payload.data?.[0];

  return {
    created: payload.created,
    dataCount: payload.data?.length ?? 0,
    firstItem: first
      ? {
          hasB64Json: Boolean(first.b64_json),
          b64JsonLength: first.b64_json?.length ?? 0,
          hasUrl: Boolean(first.url),
          url: first.url ? redactUrl(first.url) : undefined,
          revisedPromptLength: first.revised_prompt?.length ?? 0,
        }
      : null,
    error: payload.error
      ? {
          message: payload.error.message,
          type: payload.error.type,
          code: payload.error.code,
        }
      : undefined,
  };
}

export function summarizeDownloadResponse(input: {
  status: number;
  contentType: string | null;
  contentLength: string | null;
  url: string;
}): Record<string, unknown> {
  return {
    status: input.status,
    contentType: input.contentType,
    contentLength: input.contentLength,
    url: redactUrl(input.url),
  };
}
