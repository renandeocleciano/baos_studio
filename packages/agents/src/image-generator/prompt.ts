import type { SlideArtDirection } from '@baos/domain';
import type { EditorialPackageAssetType } from '@baos/domain';

export interface PresenterConfig {
  name: string;
  description?: string;
}

const BASE_STYLE_CONTEXT = [
  'Instagram carousel slide',
  'vertical 4:5 aspect ratio',
  'premium editorial motorsport aesthetic',
  'clean visual composition',
  'no small illegible text',
  'coherent with Box Aberto brand',
].join(', ');

const PRESENTER_CONTEXT = [
  'Use Maya as the on-camera presenter',
  'maintain consistent presenter identity across slides',
  'do not change facial identity or wardrobe abruptly',
  'premium motorsport studio environment',
  'broadcast-quality lighting',
].join(', ');

export function mapVisualApproachToAssetType(
  visualApproach: SlideArtDirection['visualApproach'],
): EditorialPackageAssetType {
  switch (visualApproach) {
    case 'PRESENTER_EXPLAINER':
      return 'PRESENTER_IMAGE';
    case 'INFOGRAPHIC':
      return 'INFOGRAPHIC';
    case 'VERIFIED_MEDIA':
      return 'SOURCE_IMAGE';
    default:
      return 'GENERATED_IMAGE';
  }
}

export function buildSlideImagePrompt(input: {
  direction: SlideArtDirection;
  presenter?: PresenterConfig;
  slideBody?: string;
}): string {
  const sections = [input.direction.imagePrompt.trim(), BASE_STYLE_CONTEXT];

  if (input.direction.visualApproach === 'PRESENTER_EXPLAINER') {
    const presenterName = input.presenter?.name ?? 'Maya';
    sections.push(
      PRESENTER_CONTEXT.replace(/Maya/g, presenterName),
      `Presenter: ${presenterName}`,
    );
    if (input.presenter?.description) {
      sections.push(input.presenter.description);
    }
  }

  if (input.slideBody?.trim()) {
    sections.push(`Slide narrative context: ${input.slideBody.trim()}`);
  }

  if (input.direction.referenceImageRequired && input.direction.referenceImageHint) {
    sections.push(`Reference guidance: ${input.direction.referenceImageHint}`);
  }

  sections.push(`Slide ${input.direction.slideIndex}`);

  return sections.filter((section) => section.length > 0).join('. ');
}
