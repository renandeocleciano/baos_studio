import type { ImageGatewayConfig } from './image-config';
import { DEFAULT_IMAGE_MODELS } from './image-config';
import type { ImageGenerationProvider } from './image-provider';
import { OpenAiImageProvider } from './providers/openai.provider';
import { StubImageProvider } from './providers/stub.provider';

export function createImageProvider(config: ImageGatewayConfig): ImageGenerationProvider {
  const model = config.model || DEFAULT_IMAGE_MODELS[config.provider];

  if (config.provider === 'OPENAI') {
    if (!config.openaiApiKey) {
      return new StubImageProvider(model);
    }
    return new OpenAiImageProvider(config.openaiApiKey, model);
  }

  return new StubImageProvider(model);
}
