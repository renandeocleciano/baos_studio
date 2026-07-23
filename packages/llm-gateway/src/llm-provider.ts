export type LlmProviderName = 'openai' | 'claude' | 'gemini';

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmCompletionRequest {
  model: string;
  messages: LlmMessage[];
  temperature?: number;
  maxTokens?: number;
  metadata?: Record<string, unknown>;
}

export interface LlmCompletionResponse {
  content: string;
  model: string;
  provider: LlmProviderName;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  metadata?: Record<string, unknown>;
}

export interface LlmProvider {
  readonly name: LlmProviderName;
  complete(request: LlmCompletionRequest): Promise<LlmCompletionResponse>;
}

export interface LlmProcessingVersion {
  provider: LlmProviderName;
  model: string;
  promptVersion: string;
  processingVersion: string;
  recordedAt: Date;
}
