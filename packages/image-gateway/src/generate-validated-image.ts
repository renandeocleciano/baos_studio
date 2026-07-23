import type {
  ImageGenerationInput,
  ImageGenerationProvider,
  ImageGenerationResult,
  ProviderResponseType,
} from './image-provider';
import {
  validateImageBuffer,
  type ImageValidationResult,
} from './validate-image';

export interface ValidatedImageGenerationResult extends ImageGenerationResult {
  validationStatus: 'passed';
  fileSizeBytes: number;
  width: number;
  height: number;
}

export class ImageValidationError extends Error {
  constructor(
    message: string,
    readonly validation: ImageValidationResult,
    readonly context: {
      provider: string;
      providerResponseType?: ProviderResponseType;
      safeResponseSummary?: Record<string, unknown>;
    },
  ) {
    super(message);
    this.name = 'ImageValidationError';
  }
}

export async function generateValidatedImage(
  provider: ImageGenerationProvider,
  input: ImageGenerationInput,
): Promise<ValidatedImageGenerationResult> {
  const generation = await provider.generateImage(input);
  const validation = validateImageBuffer(generation.imageBuffer);

  if (validation.validationStatus !== 'passed') {
    throw new ImageValidationError(
      validation.validationError ?? 'Generated image failed validation',
      validation,
      {
        provider: generation.provider,
        providerResponseType: generation.providerResponseType,
        safeResponseSummary: generation.safeResponseSummary,
      },
    );
  }

  return {
    ...generation,
    mimeType: validation.mimeType!,
    validationStatus: 'passed',
    fileSizeBytes: validation.fileSizeBytes,
    width: validation.width!,
    height: validation.height!,
  };
}
