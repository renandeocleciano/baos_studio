export const KNOWLEDGE_EXTRACTION_PROMPT_VERSION = '1.0.0';
export const KNOWLEDGE_EXTRACTION_PROCESSING_VERSION = 'v1';
export const KNOWLEDGE_TARGET_LANGUAGE = 'pt-BR';

export const EDITORIAL_DIRECTOR_PROMPT_VERSION = '2.1.0';
export const EDITORIAL_PLANNER_PROMPT_VERSION = '2.3.0';
export const ART_DIRECTOR_PROMPT_VERSION = '1.1.0';

export type LlmProviderKind = 'openai' | 'claude' | 'gemini';

export interface LlmGatewayConfig {
  provider: LlmProviderKind;
  model: string;
  openaiApiKey?: string;
  anthropicApiKey?: string;
  geminiApiKey?: string;
  fetchImpl?: typeof globalThis.fetch;
}

export const DEFAULT_LLM_MODELS: Record<LlmProviderKind, string> = {
  openai: 'gpt-4o-mini',
  claude: 'claude-3-5-haiku-20241022',
  gemini: 'gemini-2.0-flash',
};

export function parseLlmProviderKind(value: string | undefined): LlmProviderKind {
  const normalized = (value ?? 'openai').trim().toLowerCase();

  if (normalized === 'openai' || normalized === 'claude' || normalized === 'gemini') {
    return normalized;
  }

  throw new Error(`Unsupported LLM provider "${value}". Use OPENAI, CLAUDE, or GEMINI.`);
}

export function estimateLlmCostUsd(
  provider: LlmProviderKind,
  usage: { promptTokens?: number; completionTokens?: number },
): number | undefined {
  const promptTokens = usage.promptTokens ?? 0;
  const completionTokens = usage.completionTokens ?? 0;

  const rates: Record<LlmProviderKind, { input: number; output: number }> = {
    openai: { input: 0.15 / 1_000_000, output: 0.6 / 1_000_000 },
    claude: { input: 0.25 / 1_000_000, output: 1.25 / 1_000_000 },
    gemini: { input: 0.1 / 1_000_000, output: 0.4 / 1_000_000 },
  };

  const rate = rates[provider];
  return promptTokens * rate.input + completionTokens * rate.output;
}
