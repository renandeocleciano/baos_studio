import type { LlmCompletionRequest, LlmCompletionResponse } from '../llm-provider';

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
  modelVersion?: string;
}

export interface GeminiProviderConfig {
  apiKey: string;
  defaultModel: string;
  fetchImpl?: typeof globalThis.fetch;
}

export class GeminiProvider {
  readonly name = 'gemini' as const;

  private readonly fetchImpl: typeof globalThis.fetch;

  constructor(private readonly config: GeminiProviderConfig) {
    this.fetchImpl = config.fetchImpl ?? globalThis.fetch;
  }

  async complete(request: LlmCompletionRequest): Promise<LlmCompletionResponse> {
    const model = request.model || this.config.defaultModel;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.config.apiKey}`;

    const response = await this.fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        generationConfig: {
          temperature: request.temperature ?? 0.2,
          maxOutputTokens: request.maxTokens ?? 4096,
          responseMimeType: 'application/json',
        },
        contents: [
          {
            role: 'user',
            parts: request.messages.map((message) => ({
              text: `[${message.role}] ${message.content}`,
            })),
          },
        ],
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Gemini request failed (${response.status}): ${body}`);
    }

    const payload = (await response.json()) as GeminiResponse;
    const content = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!content) {
      throw new Error('Gemini response did not include text content');
    }

    return {
      content,
      model: payload.modelVersion ?? model,
      provider: 'gemini',
      usage: {
        promptTokens: payload.usageMetadata?.promptTokenCount,
        completionTokens: payload.usageMetadata?.candidatesTokenCount,
        totalTokens: payload.usageMetadata?.totalTokenCount,
      },
    };
  }
}
