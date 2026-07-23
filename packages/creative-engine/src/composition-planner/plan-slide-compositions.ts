import type {
  LayoutBlueprint,
  LayoutType,
  PresenterStrategy,
  SelectedSlideAssets,
  SlideArtDirection,
  SlideComposition,
  TextBlock,
} from '@baos/domain';
import type { BrandSystem } from '@baos/domain';
import type { SlideScriptContext } from '../types';
import type { PresenterDatasetContext } from '../presenter/presenter-dataset-loader';
import { DEFAULT_BOX_ABERTO_BRAND_SYSTEM } from '../brand/brand-system-loader';
import { executeLayoutBlueprints } from '../editorial-director/execute-layout-blueprint';
import { filterRenderableBlueprints } from '../editorial-director/validate-layout-blueprint';
import {
  noPresenterStrategy,
  planCarouselPresenterAssignments,
  resolveSlidePresenterStrategy,
} from '../presenter/presenter-strategy-policy';

const EDITORIAL_LAYOUT: LayoutType = 'EDITORIAL_FRAME';

function buildTextBlocks(slide: SlideScriptContext | undefined): TextBlock[] {
  if (!slide) return [];

  const blocks: TextBlock[] = [];
  const lines = slide.body.split('\n').map((line) => line.trim()).filter(Boolean);

  if (lines[0]) {
    blocks.push({ id: 'headline', text: lines[0], role: 'headline', maxLines: 2 });
  }
  if (lines.length > 1) {
    blocks.push({
      id: 'body',
      text: lines.slice(1).join('\n'),
      role: 'body',
      maxLines: 4,
    });
  }

  return blocks;
}

function redElementForFrame(slideIndex: number, primaryColor: string): string {
  const variants = [
    `full-width bottom editorial banner in Box Aberto red (${primaryColor})`,
    `vertical red accent bar + red glow on left edge (${primaryColor})`,
    `red diagonal slash + red callout frame (${primaryColor})`,
    `red top rule + red gradient vignette (${primaryColor})`,
    `red CTA band with subtle red light leak (${primaryColor})`,
  ];
  return variants[(slideIndex - 1) % variants.length]!;
}

function narrativeBriefForFrame(input: {
  slide: SlideScriptContext | undefined;
  direction: SlideArtDirection;
  slideIndex: number;
  totalSlides: number;
  strategy: PresenterStrategy;
}): string {
  const role = input.slide?.role ?? 'development';
  const subject = directionSubjectHints(input.direction);
  const contentFirst =
    input.strategy.mode === 'NO_PRESENTER'
      ? 'Content, photography and editorial message are the only protagonists.'
      : `Maya appears as ${input.strategy.mode.replaceAll('_', ' ').toLowerCase()} at ${input.strategy.sizePercent}% — never the main subject.`;

  if (input.direction.visualApproach === 'INFOGRAPHIC' || role === 'development') {
    return [
      'Explain the strategic story as a premium motorsport magazine spread.',
      'Prioritize pit lane photography, tyres, boxes, telemetry mood and real F1 evidence.',
      contentFirst,
      `Narrative focus: ${subject}`,
    ].join(' ');
  }

  if (role === 'revelation' || input.direction.visualApproach === 'PRESENTER_EXPLAINER') {
    return [
      'Reveal the insight with dramatic editorial lighting and real F1 photography.',
      contentFirst,
      `Narrative focus: ${subject}`,
    ].join(' ');
  }

  if (role === 'opening' || input.slideIndex === 1) {
    return [
      'Opening editorial frame — magazine cover energy for Instagram carousel.',
      'Hero photography and Box Aberto typography dominate.',
      contentFirst,
      `Narrative focus: ${subject}`,
    ].join(' ');
  }

  if (role === 'conclusion' || input.slideIndex === input.totalSlides) {
    return [
      'Closing editorial frame with CTA energy — question or takeaway.',
      'Box Aberto brand dominant. Maya only as editorial signature if planned.',
      contentFirst,
      `Narrative focus: ${subject}`,
    ].join(' ');
  }

  return [
    'Premium Box Aberto editorial frame — full photographic composition.',
    contentFirst,
    `Narrative focus: ${subject}`,
  ].join(' ');
}

function directionSubjectHints(direction: SlideArtDirection): string {
  return [direction.subject, direction.background, direction.shotType, direction.imagePrompt]
    .filter(Boolean)
    .join(' · ');
}

function visualElementsForFrame(
  strategy: PresenterStrategy,
  hasSource: boolean,
  direction: SlideArtDirection,
): string[] {
  const elements = [
    'editorial-frame',
    'box-aberto-red-accent',
    'cinematic-photography',
    'motorsport-texture',
    'editorial-typography',
    'depth-and-atmosphere',
    'content-first',
  ];

  if (hasSource) elements.push('verified-news-photography', 'editorial-framing');
  if (strategy.mode !== 'NO_PRESENTER') {
    elements.push('editorial-signature', strategy.mode.toLowerCase());
  }
  if (direction.visualApproach === 'INFOGRAPHIC') {
    elements.push('conceptual-editorial-layers', 'red-callouts');
  }

  return elements;
}

export function planSlideCompositions(input: {
  slideArtDirections: SlideArtDirection[];
  script: SlideScriptContext[];
  selectedAssets: SelectedSlideAssets[];
  presenterDataset: PresenterDatasetContext | null;
  brandSystem?: BrandSystem;
  layoutBlueprints?: LayoutBlueprint[];
}): SlideComposition[] {
  if (input.layoutBlueprints && input.layoutBlueprints.length > 0) {
    return executeLayoutBlueprints({
      layoutBlueprints: filterRenderableBlueprints(input.layoutBlueprints),
      script: input.script,
      selectedAssets: input.selectedAssets,
      presenterDataset: input.presenterDataset,
      brandSystem: input.brandSystem,
    });
  }

  const brand = input.brandSystem ?? DEFAULT_BOX_ABERTO_BRAND_SYSTEM;
  const totalSlides = input.slideArtDirections.length;
  const presenterAssignments = planCarouselPresenterAssignments({
    totalSlides,
    directions: input.slideArtDirections,
    script: input.script,
  });
  const sourceUsage = new Map<string, number>();

  return input.slideArtDirections.map((direction) => {
    const slide = input.script.find((entry) => entry.index === direction.slideIndex);
    const selection = input.selectedAssets.find((entry) => entry.slideIndex === direction.slideIndex);
    const hasSource = Boolean(selection?.primaryAssetId);

    const strategy =
      input.presenterDataset?.canUsePresenter
        ? resolveSlidePresenterStrategy({
            slideIndex: direction.slideIndex,
            totalSlides,
            direction,
            hasSource,
            assignments: presenterAssignments,
            presenterId: input.presenterDataset.profile.id,
          })
        : noPresenterStrategy('Official Maya references unavailable');

    const primaryAssetId = selection?.primaryAssetId;
    if (primaryAssetId) {
      sourceUsage.set(primaryAssetId, (sourceUsage.get(primaryAssetId) ?? 0) + 1);
    }

    const visualElements = visualElementsForFrame(strategy, hasSource, direction);
    if (primaryAssetId && (sourceUsage.get(primaryAssetId) ?? 0) > 1) {
      visualElements.push('alternate-crop', 'duotone-overlay', 'editorial-reframe');
    }

    const usePresenter = strategy.mode !== 'NO_PRESENTER';

    return {
      slideIndex: direction.slideIndex,
      layoutType: EDITORIAL_LAYOUT,
      usePresenter,
      presenterId: strategy.presenterId,
      presenterExpression: strategy.expression,
      presenterPose: strategy.pose,
      presenterPosition:
        strategy.placement === 'left' || strategy.placement === 'bottom-left'
          ? 'left'
          : strategy.placement === 'right' || strategy.placement === 'bottom-right'
            ? 'right'
            : strategy.placement === 'center'
              ? 'center'
              : null,
      useSourceImage: hasSource,
      sourceImageId: primaryAssetId ?? null,
      backgroundType: 'generated',
      textBlocks: buildTextBlocks(slide),
      safeAreas: { top: 120, right: 80, bottom: 180, left: 80 },
      visualElements,
      generationMode: 'GENERATE_FINAL_SLIDE',
      brandColorUsage: `${brand.brand.primaryColor} mandatory accent on ${brand.brand.backgroundDark}`,
      redDesignElement: redElementForFrame(direction.slideIndex, brand.brand.primaryColor),
      textZone: 'integrated editorial typography zone — never floating on empty canvas',
      presenterStrategy: strategy,
    };
  });
}

export function buildEditorialFrameBrief(input: {
  slide: SlideScriptContext | undefined;
  direction: SlideArtDirection;
  slideIndex: number;
  totalSlides: number;
  assetLabels: string[];
  presenterStrategy?: PresenterStrategy;
}): string {
  const narrative = narrativeBriefForFrame({
    slide: input.slide,
    direction: input.direction,
    slideIndex: input.slideIndex,
    totalSlides: input.totalSlides,
    strategy: input.presenterStrategy ?? noPresenterStrategy('Content-first frame'),
  });

  const assets =
    input.assetLabels.length > 0
      ? `Available editorial assets: ${input.assetLabels.join(', ')}. Choose hero, secondary, background and foreground layers cinematically.`
      : 'No source files attached — still create full motorsport editorial photography with texture, light and atmosphere (never a blank canvas).';

  return `${narrative} ${assets}`;
}
