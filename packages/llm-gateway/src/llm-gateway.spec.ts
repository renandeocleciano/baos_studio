import { describe, expect, it, vi } from 'vitest';
import { createLlmProvider } from './create-llm-provider';
import { extractJsonObject, parseJsonResponse } from './json-response';
import { parseLlmProviderKind } from './llm-config';

describe('parseLlmProviderKind', () => {
  it('parses provider names case-insensitively', () => {
    expect(parseLlmProviderKind('OPENAI')).toBe('openai');
    expect(parseLlmProviderKind('claude')).toBe('claude');
    expect(parseLlmProviderKind('Gemini')).toBe('gemini');
  });
});

describe('json-response', () => {
  it('extracts JSON from fenced responses', () => {
    const json = extractJsonObject('```json\n{"ok":true}\n```');
    expect(JSON.parse(json)).toEqual({ ok: true });
  });

  it('parses plain JSON objects', () => {
    expect(parseJsonResponse<{ a: number }>('{"a":1}')).toEqual({ a: 1 });
  });
});

describe('OpenAiProvider', () => {
  it('maps chat completion response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          model: 'gpt-4o-mini',
          choices: [{ message: { content: '{"ok":true}' } }],
          usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
        }),
        { status: 200 },
      ),
    );

    const provider = createLlmProvider({
      provider: 'openai',
      model: 'gpt-4o-mini',
      openaiApiKey: 'test-key',
      fetchImpl: fetchMock,
    });

    const response = await provider.complete({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: 'hello' }],
    });

    expect(response.provider).toBe('openai');
    expect(response.content).toBe('{"ok":true}');
    expect(response.usage?.totalTokens).toBe(15);
  });
});

describe('createLlmProvider fallback', () => {
  it('defers missing API key errors until completion', async () => {
    const provider = createLlmProvider({ provider: 'openai', model: 'gpt-4o-mini' });
    await expect(
      provider.complete({ model: 'gpt-4o-mini', messages: [{ role: 'user', content: 'x' }] }),
    ).rejects.toThrow('OPENAI_API_KEY is required');
  });
});
