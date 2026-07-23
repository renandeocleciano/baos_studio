import type { ImageGenerationInput, ImageGenerationProvider } from '../image-provider';

/** Disabled in production — never returns placeholder imagery. */
export class StubImageProvider implements ImageGenerationProvider {
  readonly name = 'stub';

  constructor(private readonly model: string) {}

  async generateImage(_input: ImageGenerationInput): Promise<never> {
    throw new Error(
      `Image provider "${this.name}" is disabled because it cannot produce real images. ` +
        'Set BAOS_IMAGE_PROVIDER=OPENAI and configure OPENAI_API_KEY.',
    );
  }
}
