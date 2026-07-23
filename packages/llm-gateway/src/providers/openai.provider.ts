import type { LlmCompletionRequest, LlmCompletionResponse } from '../llm-provider';

interface OpenAiChatResponse {
  model: string;
  choices?: Array<{ message?: { content?: string } }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

export interface OpenAiProviderConfig {
  apiKey: string;
  defaultModel: string;
  fetchImpl?: typeof globalThis.fetch;
}

export class OpenAiProvider {
  readonly name = 'openai' as const;

  private readonly fetchImpl: typeof globalThis.fetch;

  constructor(private readonly config: OpenAiProviderConfig) {
    this.fetchImpl = config.fetchImpl ?? globalThis.fetch;
  }

  async complete(request: LlmCompletionRequest): Promise<LlmCompletionResponse> {
    const response = await this.fetchImpl('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: request.model || this.config.defaultModel,
        messages: request.messages,
        temperature: request.temperature ?? 0.2,
        max_tokens: request.maxTokens,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`OpenAI request failed (${response.status}): ${body}`);
    }

    const payload = (await response.json()) as OpenAiChatResponse;
    const content = payload.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('OpenAI response did not include message content');
    }

    return {
      content,
      model: payload.model,
      provider: 'openai',
      usage: {
        promptTokens: payload.usage?.prompt_tokens,
        completionTokens: payload.usage?.completion_tokens,
        totalTokens: payload.usage?.total_tokens,
      },
    };
  }
}
