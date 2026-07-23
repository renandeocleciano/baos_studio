export const CAROUSEL_WIDTH = 1080;
export const CAROUSEL_HEIGHT = 1350;

export function buildPartialAssetRelativePath(
  packageId: string,
  slideIndex: number,
  kind: 'presenter' | 'background' | 'source' | 'infographic',
  extension: 'png' | 'svg' | 'jpg' | 'jpeg' = 'png',
): string {
  return `generated/editorial-packages/${packageId}/partials/${slideIndex}-${kind}.${extension}`;
}

export function buildFinalSlideRelativePath(packageId: string, slideIndex: number): string {
  return `generated/editorial-packages/${packageId}/final/${slideIndex}.png`;
}
