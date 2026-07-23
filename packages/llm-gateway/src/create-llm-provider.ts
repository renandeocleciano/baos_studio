import type { LlmCompletionRequest, LlmCompletionResponse, LlmProvider } from './llm-provider';
import { DEFAULT_LLM_MODELS, type LlmGatewayConfig, type LlmProviderKind } from './llm-config';
import { ClaudeProvider } from './providers/claude.provider';
import { GeminiProvider } from './providers/gemini.provider';
import { OpenAiProvider } from './providers/openai.provider';

function createMissingKeyProvider(provider: LlmProviderKind, envVar: string): LlmProvider {
  return {
    name: provider,
    async complete(): Promise<LlmCompletionResponse> {
      throw new Error(`${envVar} is required when BAOS_LLM_PROVIDER is ${provider.toUpperCase()}`);
    },
  };
}

export function createLlmProvider(config: LlmGatewayConfig): LlmProvider {
  const model = config.model || DEFAULT_LLM_MODELS[config.provider];

  switch (config.provider) {
    case 'openai':
      if (!config.openaiApiKey) {
        return createMissingKeyProvider('openai', 'OPENAI_API_KEY');
      }
      return new OpenAiProvider({
        apiKey: config.openaiApiKey,
        defaultModel: model,
        fetchImpl: config.fetchImpl,
      });
    case 'claude':
      if (!config.anthropicApiKey) {
        return createMissingKeyProvider('claude', 'ANTHROPIC_API_KEY');
      }
      return new ClaudeProvider({
        apiKey: config.anthropicApiKey,
        defaultModel: model,
        fetchImpl: config.fetchImpl,
      });
    case 'gemini':
      if (!config.geminiApiKey) {
        return createMissingKeyProvider('gemini', 'GEMINI_API_KEY');
      }
      return new GeminiProvider({
        apiKey: config.geminiApiKey,
        defaultModel: model,
        fetchImpl: config.fetchImpl,
      });
    default:
      throw new Error(`Unsupported provider: ${config.provider as LlmProviderKind}`);
  }
}

export async function completeJson(
  provider: LlmProvider,
  request: LlmCompletionRequest,
): Promise<LlmCompletionResponse> {
  const response = await provider.complete({
    ...request,
    messages: [
      ...request.messages,
      {
        role: 'user',
        content: 'Respond with a single valid JSON object only. No markdown fences, no commentary.',
      },
    ],
  });

  return response;
}
