import { describe, expect, it } from 'vitest';
import {
  buildOpenAiImageRequestBody,
  buildOpenAiImageRequestBodyWithoutResponseFormat,
  isGptImageModel,
  isOpenAiResponseFormatError,
  supportsOpenAiResponseFormat,
} from './providers/openai-image-request';

describe('openai image request builder', () => {
  it('omits response_format for gpt-image models', () => {
    const body = buildOpenAiImageRequestBody('gpt-image-1', 'test prompt');

    expect(isGptImageModel('gpt-image-1')).toBe(true);
    expect(body).not.toHaveProperty('response_format');
    expect(body.size).toBe('1024x1536');
    expect(body.output_format).toBe('png');
  });

  it('includes response_format for dall-e-3', () => {
    const body = buildOpenAiImageRequestBody('dall-e-3', 'test prompt');

    expect(supportsOpenAiResponseFormat('dall-e-3')).toBe(true);
    expect(body.response_format).toBe('b64_json');
    expect(body.size).toBe('1024x1792');
  });

  it('strips response_format for retry payloads', () => {
    const body = buildOpenAiImageRequestBodyWithoutResponseFormat('dall-e-3', 'test prompt');
    expect(body).not.toHaveProperty('response_format');
    expect(body.size).toBe('1024x1792');
  });

  it('detects response_format API errors', () => {
    expect(
      isOpenAiResponseFormatError({
        error: { param: 'response_format', message: "Unknown parameter: 'response_format'." },
      }),
    ).toBe(true);
  });
});
