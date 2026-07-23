import type { ImageGenerationInput, ImageGenerationProvider, ImageGenerationResult } from '../image-provider';
import { resolveReferenceImages } from '../image-provider';
import { createValidationFixturePng } from '../testing/create-validation-fixture-png';

/** Test-only provider that returns a real PNG passing validation gates. */
export class FixtureImageProvider implements ImageGenerationProvider {
  readonly name = 'fixture';

  async generateImage(input: ImageGenerationInput): Promise<ImageGenerationResult> {
    const buffer = createValidationFixturePng();
    const references = resolveReferenceImages(input);

    return {
      imageBuffer: buffer,
      mimeType: 'image/png',
      provider: this.name,
      model: 'fixture-v1',
      revisedPrompt: input.prompt,
      providerResponseType: 'buffer',
      safeResponseSummary: {
        source: 'fixture',
        fileSizeBytes: buffer.length,
        referenceImagesSent: references.length,
      },
    };
  }
}
