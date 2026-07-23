import type { SelectedSlideAssets, SlideArtDirection } from '@baos/domain';
import type { SlideScriptContext } from '../types';

export interface MediaAssetInput {
  id: string;
  fileName: string;
  alt?: string | null;
  localPath: string;
  sourceUrl: string;
  position?: number;
}

const MAX_SOURCE_IMAGES_PER_SLIDE = 2;
const MAX_REUSE_ACROSS_SLIDES = 2;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9à-ú]+/i)
    .filter((token) => token.length > 2);
}

function scoreAssetForSlide(
  asset: MediaAssetInput,
  slide: SlideScriptContext | undefined,
  direction: SlideArtDirection,
  globalUsage: Map<string, number>,
): number {
  const haystack = [
    asset.fileName,
    asset.alt ?? '',
    asset.sourceUrl,
    direction.subject,
    direction.background,
    direction.referenceImageHint ?? '',
    slide?.body ?? '',
    slide?.claim ?? '',
  ]
    .join(' ')
    .toLowerCase();

  const keywords = [
    ...tokenize(direction.subject),
    ...tokenize(slide?.body ?? ''),
    ...tokenize(direction.referenceImageHint ?? ''),
  ];

  let score = 0;
  for (const keyword of keywords) {
    if (haystack.includes(keyword)) score += 2;
  }

  if (direction.visualApproach === 'VERIFIED_MEDIA') score += 5;
  if (direction.referenceImageRequired) score += 3;
  if (asset.position === 0) score += 1;

  const usageCount = globalUsage.get(asset.id) ?? 0;
  if (usageCount >= MAX_REUSE_ACROSS_SLIDES) score -= 20;
  else if (usageCount > 0) score -= usageCount * 4;

  return score;
}

export function selectSlideAssets(input: {
  slideArtDirections: SlideArtDirection[];
  script: SlideScriptContext[];
  mediaAssets: MediaAssetInput[];
}): SelectedSlideAssets[] {
  const globalUsage = new Map<string, number>();

  return input.slideArtDirections.map((direction) => {
    const slide = input.script.find((entry) => entry.index === direction.slideIndex);

    const ranked = input.mediaAssets
      .map((asset) => ({
        assetId: asset.id,
        fileName: asset.fileName,
        localPath: asset.localPath,
        sourceUrl: asset.sourceUrl,
        alt: asset.alt,
        score: scoreAssetForSlide(asset, slide, direction, globalUsage),
      }))
      .filter((entry) => entry.score > 0)
      .sort((left, right) => right.score - left.score);

    const picked = ranked.slice(0, MAX_SOURCE_IMAGES_PER_SLIDE);
    const primary = picked[0] ?? null;
    const wantsSource =
      direction.visualApproach === 'VERIFIED_MEDIA' ||
      direction.referenceImageRequired ||
      ranked.length > 0;

    let assetRole: SelectedSlideAssets['assetRole'] = 'NONE';
    if (primary && wantsSource) {
      assetRole =
        direction.visualApproach === 'VERIFIED_MEDIA'
          ? 'HERO_SOURCE_IMAGE'
          : direction.referenceImageRequired
            ? 'EVIDENCE_IMAGE'
            : 'BACKGROUND_SOURCE_IMAGE';
    }

    for (const asset of picked) {
      globalUsage.set(asset.assetId, (globalUsage.get(asset.assetId) ?? 0) + 1);
    }

    return {
      slideIndex: direction.slideIndex,
      selectedAssets: picked,
      primaryAssetId: primary?.assetId ?? null,
      assetRole,
      reason: primary
        ? `Matched ${picked.length} source media asset(s) for slide context`
        : 'No relevant source media found for this slide',
      confidence: primary ? Math.min(0.95, 0.45 + primary.score * 0.08) : 0.2,
      usedAssetIds: picked.map((asset) => asset.assetId),
    };
  });
}
