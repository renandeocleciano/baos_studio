import { describe, expect, it } from 'vitest';
import { decodeBase64Image, resolveProviderImage } from './resolve-image-buffer';
import { createValidationFixturePng } from './testing/create-validation-fixture-png';
import {
  isJpegMagic,
  isPngMagic,
  MIN_IMAGE_FILE_BYTES,
  validateImageBuffer,
} from './validate-image';
import { generateValidatedImage, ImageValidationError } from './generate-validated-image';
import { FixtureImageProvider } from './providers/fixture.provider';
import { StubImageProvider } from './providers/stub.provider';

describe('validateImageBuffer', () => {
  it('accepts a real PNG fixture with valid magic bytes and dimensions', () => {
    const buffer = createValidationFixturePng();
    const result = validateImageBuffer(buffer);

    expect(result.validationStatus).toBe('passed');
    expect(result.mimeType).toBe('image/png');
    expect(result.width).toBeGreaterThanOrEqual(256);
    expect(result.height).toBeGreaterThanOrEqual(256);
    expect(result.fileSizeBytes).toBeGreaterThanOrEqual(MIN_IMAGE_FILE_BYTES);
    expect(isPngMagic(buffer)).toBe(true);
  });

  it('rejects buffers with invalid magic bytes', () => {
    const result = validateImageBuffer(Buffer.alloc(12_000, 0x41));
    expect(result.validationStatus).toBe('failed');
    expect(result.validationError).toContain('magic bytes');
  });

  it('rejects tiny PNG buffers', () => {
    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    const result = validateImageBuffer(tinyPng);
    expect(result.validationStatus).toBe('failed');
    expect(result.validationError).toContain('too small');
  });
});

describe('resolveProviderImage', () => {
  it('decodes base64 payloads', async () => {
    const source = createValidationFixturePng();
    const resolved = await resolveProviderImage({
      base64: source.toString('base64'),
    });

    expect(resolved.providerResponseType).toBe('base64');
    expect(resolved.imageBuffer.length).toBe(source.length);
    expect(isPngMagic(resolved.imageBuffer)).toBe(true);
  });

  it('rejects invalid base64 payloads', () => {
    expect(() => decodeBase64Image('%%%invalid%%%')).toThrow(/invalid base64/i);
  });
});

describe('generateValidatedImage', () => {
  it('returns validated metadata for fixture provider', async () => {
    const result = await generateValidatedImage(new FixtureImageProvider(), {
      prompt: 'Slide 1 test prompt',
    });

    expect(result.validationStatus).toBe('passed');
    expect(result.providerResponseType).toBe('buffer');
    expect(result.width).toBeGreaterThan(0);
    expect(result.height).toBeGreaterThan(0);
    expect(result.fileSizeBytes).toBeGreaterThanOrEqual(MIN_IMAGE_FILE_BYTES);
  });

  it('fails explicitly for disabled stub provider', async () => {
    await expect(
      generateValidatedImage(new StubImageProvider('stub-v1'), {
        prompt: 'Slide 1',
      }),
    ).rejects.toThrow(/disabled/i);
  });

  it('throws ImageValidationError for undersized images', async () => {
    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );

    const provider = {
      name: 'tiny',
      async generateImage() {
        return {
          imageBuffer: tinyPng,
          mimeType: 'image/png',
          provider: 'tiny',
          providerResponseType: 'buffer' as const,
          safeResponseSummary: { source: 'test' },
        };
      },
    };

    try {
      await generateValidatedImage(provider, { prompt: 'test' });
      expect.fail('Expected validation error');
    } catch (error) {
      expect(error).toBeInstanceOf(ImageValidationError);
      expect((error as ImageValidationError).validation.validationStatus).toBe('failed');
    }
  });
});

describe('jpeg magic bytes', () => {
  it('detects JPEG signature', () => {
    expect(isJpegMagic(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
  });
});
