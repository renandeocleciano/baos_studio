export const IMAGE_GENERATION_PROMPT_VERSION = '1.0.0';

export const DEFAULT_IMAGE_MODELS = {
  OPENAI: 'gpt-image-1',
  STUB: 'stub-v1',
} as const;

export type ImageProviderKind = 'STUB' | 'OPENAI';

export function parseImageProviderKind(value: string | undefined): ImageProviderKind {
  const normalized = (value ?? 'OPENAI').trim().toUpperCase();
  if (normalized === 'STUB') return 'STUB';
  return 'OPENAI';
}

export interface ImageGatewayConfig {
  provider: ImageProviderKind;
  model: string;
  openaiApiKey?: string;
}
