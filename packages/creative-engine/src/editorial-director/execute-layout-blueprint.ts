import type {
  BrandSystem,
  LayoutBlueprint,
  LayoutTemplate,
  LayoutType,
  MayaBlueprintMode,
  PresenterStrategy,
  PresenterStrategyMode,
  SelectedSlideAssets,
  SlideComposition,
  TextBlock,
} from '@baos/domain';
import type { PresenterDatasetContext } from '../presenter/presenter-dataset-loader';
import type { SlideScriptContext } from '../types';
import { DEFAULT_BOX_ABERTO_BRAND_SYSTEM } from '../brand/brand-system-loader';
import {
  buildPresenterStrategy,
  noPresenterStrategy,
  pickPresenterExpression,
  pickPresenterPose,
} from '../presenter/presenter-strategy-policy';
import { templateToLayoutType } from './validate-layout-blueprint';

function mayaModeToPresenterMode(mode: MayaBlueprintMode): PresenterStrategyMode {
  if (mode === 'lower_third' || mode === 'small_presenter') {
    return 'COMMENTATOR_WINDOW';
  }
  if (
    mode === 'HERO_PRESENTER' ||
    mode === 'EDITORIAL_SIGNATURE' ||
    mode === 'COMMENTATOR_WINDOW' ||
    mode === 'PICTURE_IN_PICTURE' ||
    mode === 'BACKGROUND_ANALYST' ||
    mode === 'NO_PRESENTER'
  ) {
    return mode;
  }
  return 'COMMENTATOR_WINDOW';
}

function layoutTypeForTemplate(template: LayoutTemplate): LayoutType {
  switch (template) {
    case 'photo_hero':
    case 'cover':
    case 'poster':
      return 'SOURCE_IMAGE_HERO_WITH_RED_EDITORIAL_BANNER';
    case 'data':
    case 'ranking':
    case 'comparison':
    case 'timeline':
      return 'INFOGRAPHIC_WITH_RED_CALLOUTS';
    case 'split':
      return 'SPLIT_SOURCE_AND_PRESENTER';
    case 'quote':
    case 'minimal':
      return 'DARK_EDITORIAL_TEXT_WITH_RED_ACCENT';
    case 'commentary':
      return 'SOURCE_IMAGE_WITH_CORNER_PRESENTER';
    case 'meme':
    case 'social':
      return 'EDITORIAL_FRAME';
    default:
      return 'EDITORIAL_FRAME';
  }
}

function buildTextBlocks(slide: SlideScriptContext | undefined): TextBlock[] {
  if (!slide) return [];
  const lines = slide.body.split('\n').map((line) => line.trim()).filter(Boolean);
  const blocks: TextBlock[] = [];
  if (lines[0]) blocks.push({ id: 'headline', text: lines[0], role: 'headline', maxLines: 2 });
  if (lines.length > 1) {
    blocks.push({ id: 'body', text: lines.slice(1).join('\n'), role: 'body', maxLines: 4 });
  }
  return blocks;
}

function presenterStrategyFromBlueprint(
  blueprint: LayoutBlueprint,
  presenterId: string | null,
): PresenterStrategy {
  if (!blueprint.maya.enabled || !presenterId) {
    return noPresenterStrategy(blueprint.maya.reason || 'Content-first — no presenter');
  }

  const mode = mayaModeToPresenterMode(blueprint.maya.mode);
  return buildPresenterStrategy({
    mode,
    reason: blueprint.maya.reason,
    presenterId,
    slideIndex: blueprint.slideIndex,
    sizePercent: blueprint.maya.maxSizePercent,
    placement: 'bottom-right',
    priority: 'content-first',
    mustNotCover: ['headline typography', 'primary photography', 'data callouts'],
    expression: pickPresenterExpression(blueprint.slideIndex, mode),
    pose: pickPresenterPose(blueprint.slideIndex, mode),
  });
}

function visualElementsForBlueprint(blueprint: LayoutBlueprint): string[] {
  const elements = [
    templateToLayoutType(blueprint.template),
    'box-aberto-brand',
    blueprint.colorMood,
    ...blueprint.visualPriority,
  ];
  if (blueprint.useRealPhotography) elements.push('verified-photography');
  if (blueprint.useDataGraphics) elements.push('data-graphics');
  if (blueprint.maya.enabled) elements.push('editorial-presenter');
  return elements;
}

export function executeLayoutBlueprints(input: {
  layoutBlueprints: LayoutBlueprint[];
  script: SlideScriptContext[];
  selectedAssets: SelectedSlideAssets[];
  presenterDataset: PresenterDatasetContext | null;
  brandSystem?: BrandSystem;
}): SlideComposition[] {
  const brand = input.brandSystem ?? DEFAULT_BOX_ABERTO_BRAND_SYSTEM;
  const presenterId = input.presenterDataset?.canUsePresenter
    ? input.presenterDataset.profile.id
    : null;

  return input.layoutBlueprints.map((blueprint) => {
    const slide = input.script.find((entry) => entry.index === blueprint.slideIndex);
    const selection = input.selectedAssets.find((entry) => entry.slideIndex === blueprint.slideIndex);
    const strategy = presenterStrategyFromBlueprint(blueprint, presenterId);
    const usePresenter = strategy.mode !== 'NO_PRESENTER';

    return {
      slideIndex: blueprint.slideIndex,
      layoutType: layoutTypeForTemplate(blueprint.template),
      usePresenter,
      presenterId: usePresenter ? presenterId : null,
      presenterExpression: strategy.expression,
      presenterPose: strategy.pose,
      presenterPosition: 'right',
      useSourceImage: Boolean(selection?.primaryAssetId) || blueprint.useVerifiedAssets,
      sourceImageId: selection?.primaryAssetId ?? null,
      backgroundType: blueprint.useRealPhotography ? 'source' : 'generated',
      textBlocks: buildTextBlocks(slide),
      safeAreas: { top: 120, right: 80, bottom: 180, left: 80 },
      visualElements: visualElementsForBlueprint(blueprint),
      generationMode: 'GENERATE_FINAL_SLIDE',
      brandColorUsage: `${brand.brand.primaryColor} accent on ${brand.brand.backgroundDark}`,
      redDesignElement: `Box Aberto red (${brand.brand.primaryColor}) — ${blueprint.colorMood}`,
      textZone: blueprint.typographyHierarchy || 'integrated editorial typography',
      presenterStrategy: strategy,
      layoutBlueprint: blueprint,
    };
  });
}
