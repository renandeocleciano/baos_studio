import imageSize from 'image-size';

export const MIN_IMAGE_FILE_BYTES = 10_240;
export const MIN_IMAGE_WIDTH = 256;
export const MIN_IMAGE_HEIGHT = 256;

export type ImageValidationStatus = 'passed' | 'failed';

export interface ImageValidationResult {
  validationStatus: ImageValidationStatus;
  validationError?: string;
  mimeType?: 'image/png' | 'image/jpeg';
  width?: number;
  height?: number;
  fileSizeBytes: number;
}

export function isPngMagic(buffer: Buffer): boolean {
  return (
    buffer.length >= 4 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  );
}

export function isJpegMagic(buffer: Buffer): boolean {
  return (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  );
}

export function detectImageMimeType(buffer: Buffer): 'image/png' | 'image/jpeg' | null {
  if (isPngMagic(buffer)) return 'image/png';
  if (isJpegMagic(buffer)) return 'image/jpeg';
  return null;
}

export function mimeTypeToExtension(mimeType: 'image/png' | 'image/jpeg'): 'png' | 'jpg' {
  return mimeType === 'image/jpeg' ? 'jpg' : 'png';
}

export function validateImageBuffer(buffer: Buffer): ImageValidationResult {
  const fileSizeBytes = buffer.length;

  if (fileSizeBytes < MIN_IMAGE_FILE_BYTES) {
    return {
      validationStatus: 'failed',
      validationError: `Image file too small (${fileSizeBytes} bytes, minimum ${MIN_IMAGE_FILE_BYTES})`,
      fileSizeBytes,
    };
  }

  const mimeType = detectImageMimeType(buffer);
  if (!mimeType) {
    return {
      validationStatus: 'failed',
      validationError: 'Invalid image magic bytes (expected PNG or JPEG)',
      fileSizeBytes,
    };
  }

  let dimensions: { width?: number; height?: number };
  try {
    dimensions = imageSize(buffer);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      validationStatus: 'failed',
      validationError: `Unable to read image dimensions: ${message}`,
      fileSizeBytes,
      mimeType,
    };
  }

  const width = dimensions.width ?? 0;
  const height = dimensions.height ?? 0;

  if (width < MIN_IMAGE_WIDTH || height < MIN_IMAGE_HEIGHT) {
    return {
      validationStatus: 'failed',
      validationError: `Image dimensions too small (${width}x${height}, minimum ${MIN_IMAGE_WIDTH}x${MIN_IMAGE_HEIGHT})`,
      fileSizeBytes,
      mimeType,
      width,
      height,
    };
  }

  return {
    validationStatus: 'passed',
    mimeType,
    width,
    height,
    fileSizeBytes,
  };
}
