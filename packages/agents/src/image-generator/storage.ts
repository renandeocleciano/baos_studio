import { join } from 'node:path';
import { posix } from 'node:path';

export type SlideImageExtension = 'png' | 'jpg';

export function buildSlideImageRelativePath(
  packageId: string,
  slideIndex: number,
  extension: SlideImageExtension = 'png',
): string {
  return posix.join(
    'generated',
    'editorial-packages',
    packageId,
    'slides',
    `${slideIndex}.${extension}`,
  );
}

export function buildSlideImageAbsolutePath(
  storageRoot: string,
  packageId: string,
  slideIndex: number,
  extension: SlideImageExtension = 'png',
): string {
  return join(storageRoot, buildSlideImageRelativePath(packageId, slideIndex, extension));
}
