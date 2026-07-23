import type { ComposedSlidePrompt, SelectedSlideAssets, SlideComposition } from '@baos/domain';
import type { PresenterDataset } from '../presenter/presenter-dataset-loader';

const NEGATIVE_PROMPT =
  'text, typography, captions, subtitles, logo, watermark, infographic numbers, chart labels, UI elements, illegible writing, glamour photography, influencer aesthetics';

function buildPresenterInjection(
  composition: SlideComposition,
  dataset: PresenterDataset,
): string {
  const defaults = dataset.profile.defaults;
  const expression = composition.presenterExpression ?? defaults.expression;
  const pose = composition.presenterPose ?? defaults.pose;
  const outfit = defaults.outfit;
  const environment = defaults.environment;
  const cameraShot = composition.layoutType.includes('SPLIT')
    ? 'medium shot, presenter cutout for split layout'
    : 'medium shot, presenter cutout with editorial negative space';
  const layoutRequirements = `Layout: ${composition.layoutType}. Position: ${composition.presenterPosition ?? 'left'}.`;
  const negativeSpace =
    composition.presenterPosition === 'right'
      ? 'Leave generous negative space on the left for text overlay.'
      : 'Leave generous negative space on the right for text overlay.';

  return [
    `Expression: ${expression}.`,
    `Pose: ${pose}.`,
    `Outfit: ${outfit}.`,
    `Environment: ${environment}.`,
    `Camera shot: ${cameraShot}.`,
    layoutRequirements,
    negativeSpace,
  ].join(' ');
}

function collectPresenterReferencePaths(dataset: PresenterDataset): string[] {
  const paths = [...dataset.identityReferencePaths];
  if (dataset.profile.visualMemory.useApprovedAsFutureReferences) {
    paths.push(...dataset.approvedMemoryPaths);
  }
  return paths;
}

function buildPresenterPrompt(
  composition: SlideComposition,
  dataset: PresenterDataset,
): { prompt: string; referenceImagePaths: string[]; blocked: boolean; reason?: string } {
  if (!dataset.canUsePresenter) {
    return {
      prompt: '',
      referenceImagePaths: [],
      blocked: true,
      reason: dataset.missingReferences.length > 0
        ? `Missing official identity references: ${dataset.missingReferences.join(', ')}`
        : 'Presenter dataset has no official identity references',
    };
  }

  const referenceImagePaths = collectPresenterReferencePaths(dataset);
  const prompt = [
    dataset.promptTemplate,
    buildPresenterInjection(composition, dataset),
    'No text, no logo, no captions, no watermarks.',
  ].join('\n\n');

  return { prompt, referenceImagePaths, blocked: false };
}

export function composeSlidePrompts(input: {
  compositions: SlideComposition[];
  selectedAssets: SelectedSlideAssets[];
  presenterDataset: PresenterDataset | null;
  storageRoot: string;
}): ComposedSlidePrompt[] {
  return input.compositions.map((composition) => {
    const selection = input.selectedAssets.find((entry) => entry.slideIndex === composition.slideIndex);
    const referenceImagePaths: string[] = [];

    if (composition.useSourceImage && composition.sourceImageId) {
      const source = selection?.selectedAssets.find((asset) => asset.assetId === composition.sourceImageId);
      if (source) referenceImagePaths.push(`${input.storageRoot}/${source.localPath}`);
    }

    if (composition.generationMode === 'SVG_INFOGRAPHIC') {
      return {
        slideIndex: composition.slideIndex,
        generationMode: composition.generationMode,
        prompt: '',
        negativePrompt: NEGATIVE_PROMPT,
        referenceImagePaths,
        metadata: { strategy: 'programmatic-svg' },
      };
    }

    if (composition.generationMode === 'USE_SOURCE_IMAGE') {
      return {
        slideIndex: composition.slideIndex,
        generationMode: composition.generationMode,
        prompt: '',
        negativePrompt: NEGATIVE_PROMPT,
        referenceImagePaths,
        metadata: { strategy: 'use-source-image-only' },
      };
    }

    if (composition.generationMode === 'COMPOSE_WITH_RENDERER' && !composition.usePresenter) {
      return {
        slideIndex: composition.slideIndex,
        generationMode: composition.generationMode,
        prompt: '',
        negativePrompt: NEGATIVE_PROMPT,
        referenceImagePaths,
        metadata: { strategy: 'renderer-only' },
      };
    }

    const needsPresenter =
      composition.usePresenter ||
      composition.generationMode === 'GENERATE_PRESENTER_ONLY' ||
      (composition.generationMode === 'COMPOSE_WITH_RENDERER' && composition.usePresenter);

    if (needsPresenter) {
      if (!input.presenterDataset || composition.presenterId !== input.presenterDataset.profile.id) {
        return {
          slideIndex: composition.slideIndex,
          generationMode: composition.generationMode,
          prompt: '',
          negativePrompt: NEGATIVE_PROMPT,
          referenceImagePaths,
          metadata: {
            blocked: true,
            reason: 'Presenter requested without a valid PresenterDataset',
          },
        };
      }

      const presenterPrompt = buildPresenterPrompt(composition, input.presenterDataset);
      if (presenterPrompt.blocked) {
        return {
          slideIndex: composition.slideIndex,
          generationMode: composition.generationMode,
          prompt: '',
          negativePrompt: NEGATIVE_PROMPT,
          referenceImagePaths,
          metadata: {
            blocked: true,
            reason: presenterPrompt.reason,
            presenterId: composition.presenterId,
          },
        };
      }

      return {
        slideIndex: composition.slideIndex,
        generationMode:
          composition.generationMode === 'COMPOSE_WITH_RENDERER'
            ? 'GENERATE_PRESENTER_ONLY'
            : composition.generationMode,
        prompt: presenterPrompt.prompt,
        negativePrompt: NEGATIVE_PROMPT,
        referenceImagePaths: [...referenceImagePaths, ...presenterPrompt.referenceImagePaths],
        metadata: {
          presenterId: input.presenterDataset.profile.id,
          identityLock: input.presenterDataset.profile.identityLock,
          officialReferences: input.presenterDataset.identityReferencePaths.length,
          approvedMemoryReferences: input.presenterDataset.approvedMemoryPaths.length,
        },
      };
    }

    if (composition.generationMode === 'GENERATE_BACKGROUND_ONLY') {
      const prompt = [
        'Premium motorsport editorial background photograph.',
        'Abstract race atmosphere, subtle track texture, cinematic lighting.',
        'Large clean negative space for text overlay.',
        'No people, no text, no logo, no infographic elements.',
      ].join(' ');

      return {
        slideIndex: composition.slideIndex,
        generationMode: composition.generationMode,
        prompt,
        negativePrompt: NEGATIVE_PROMPT,
        referenceImagePaths,
        metadata: { strategy: 'background-only' },
      };
    }

    return {
      slideIndex: composition.slideIndex,
      generationMode: composition.generationMode,
      prompt: '',
      negativePrompt: NEGATIVE_PROMPT,
      referenceImagePaths,
      metadata: { strategy: 'renderer-fallback' },
    };
  });
}
