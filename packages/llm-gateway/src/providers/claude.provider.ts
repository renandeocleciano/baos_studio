import type { LlmCompletionRequest, LlmCompletionResponse } from '../llm-provider';

interface ClaudeResponse {
  model: string;
  content?: Array<{ type: string; text?: string }>;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
  };
}

export interface ClaudeProviderConfig {
  apiKey: string;
  defaultModel: string;
  fetchImpl?: typeof globalThis.fetch;
}

export class ClaudeProvider {
  readonly name = 'claude' as const;

  private readonly fetchImpl: typeof globalThis.fetch;

  constructor(private readonly config: ClaudeProviderConfig) {
    this.fetchImpl = config.fetchImpl ?? globalThis.fetch;
  }

  async complete(request: LlmCompletionRequest): Promise<LlmCompletionResponse> {
    const system = request.messages.find((message) => message.role === 'system')?.content;
    const userMessages = request.messages.filter((message) => message.role !== 'system');

    const response = await this.fetchImpl('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': this.config.apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: request.model || this.config.defaultModel,
        max_tokens: request.maxTokens ?? 4096,
        temperature: request.temperature ?? 0.2,
        system,
        messages: userMessages.map((message) => ({
          role: message.role === 'assistant' ? 'assistant' : 'user',
          content: message.content,
        })),
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Claude request failed (${response.status}): ${body}`);
    }

    const payload = (await response.json()) as ClaudeResponse;
    const content = payload.content?.find((block) => block.type === 'text')?.text;
    if (!content) {
      throw new Error('Claude response did not include text content');
    }

    return {
      content,
      model: payload.model,
      provider: 'claude',
      usage: {
        promptTokens: payload.usage?.input_tokens,
        completionTokens: payload.usage?.output_tokens,
        totalTokens:
          (payload.usage?.input_tokens ?? 0) + (payload.usage?.output_tokens ?? 0) || undefined,
      },
    };
  }
}
