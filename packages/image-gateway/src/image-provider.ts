export type ProviderResponseType = 'base64' | 'url' | 'buffer';

export interface ImageReferenceImage {
  path: string;
  role?: string;
}

export interface ImageGenerationInput {
  prompt: string;
  negativePrompt?: string;
  width?: number;
  height?: number;
  aspectRatio?: '4:5';
  /** @deprecated use referenceImages */
  referenceImagePath?: string;
  referenceImages?: ImageReferenceImage[];
}

export interface ImageGenerationResult {
  imageBuffer: Buffer;
  mimeType: string;
  provider: string;
  model?: string;
  revisedPrompt?: string;
  providerResponseType: ProviderResponseType;
  safeResponseSummary: Record<string, unknown>;
}

export interface ImageGenerationProvider {
  readonly name: string;
  generateImage(input: ImageGenerationInput): Promise<ImageGenerationResult>;
}

export function resolveReferenceImages(input: ImageGenerationInput): ImageReferenceImage[] {
  if (input.referenceImages && input.referenceImages.length > 0) {
    return input.referenceImages;
  }
  if (input.referenceImagePath) {
    return [{ path: input.referenceImagePath }];
  }
  return [];
}
