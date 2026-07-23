import type {
  BrandSystem,
  CreativeBrandGuidelines,
  CreativePackage,
  CreativeReferenceImage,
  PresenterStrategy,
  SlideArtDirection,
  SlideComposition,
} from '@baos/domain';
import type { PresenterDataset } from '../presenter/presenter-dataset-loader';
import type { SlideScriptContext } from '../types';
import { brandSystemToGuidelines, DEFAULT_BOX_ABERTO_BRAND_SYSTEM } from '../brand/brand-system-loader';
import { buildEditorialFrameBrief } from '../composition-planner/plan-slide-compositions';
import { translateBlueprintToPrompt } from '../editorial-director/translate-blueprint-to-prompt';

export const BOX_ABERTO_BRAND_GUIDELINES: CreativeBrandGuidelines = brandSystemToGuidelines(
  DEFAULT_BOX_ABERTO_BRAND_SYSTEM,
);

const MAX_REFERENCE_IMAGES = 6;

export interface PackageMediaAsset {
  id: string;
  fileName: string;
  localPath: string;
  sourceUrl: string;
  alt?: string | null;
}

function formatPresenterStrategy(strategy: PresenterStrategy): string {
  if (strategy.mode === 'NO_PRESENTER') {
    return `NO_PRESENTER — ${strategy.reason}`;
  }

  const sizePercent = strategy.sizePercent ?? strategy.approximateSizePercent;

  return [
    `mode: ${strategy.mode}`,
    `reason: ${strategy.reason}`,
    `placement: ${strategy.position ?? strategy.placement ?? 'editorial corner'}`,
    `size: ${sizePercent}% of frame`,
    `priority: ${strategy.priority ?? 'content-first'}`,
    `must not cover: ${(strategy.mustNotCover ?? []).join(', ') || 'headline and hero photography'}`,
    `expression: ${strategy.expression ?? 'analytical_neutral'}`,
    `pose: ${strategy.pose ?? 'arms_relaxed'}`,
  ].join('; ');
}

function collectFrameAssetPool(input: {
  storageRoot: string;
  slideIndex: number;
  slideSelection: {
    selectedAssets: Array<{
      assetId: string;
      fileName: string;
      localPath: string;
      alt?: string | null;
    }>;
  } | undefined;
  allMediaAssets: PackageMediaAsset[];
}): CreativeReferenceImage[] {
  const seen = new Set<string>();
  const pool: CreativeReferenceImage[] = [];

  const push = (asset: PackageMediaAsset) => {
    if (seen.has(asset.id)) return;
    seen.add(asset.id);
    pool.push({
      path: `${input.storageRoot}/${asset.localPath}`,
      role: 'news_source',
      label: asset.alt ?? asset.fileName,
    });
  };

  for (const asset of input.slideSelection?.selectedAssets ?? []) {
    push({
      id: asset.assetId,
      fileName: asset.fileName,
      localPath: asset.localPath,
      sourceUrl: '',
      alt: asset.alt,
    });
  }

  for (const asset of input.allMediaAssets) {
    if (pool.length >= MAX_REFERENCE_IMAGES) break;
    push(asset);
  }

  return pool;
}

export function buildImagePrompt(
  pkg: Pick<
    CreativePackage,
    | 'slideText'
    | 'editorialFrameBrief'
    | 'availableAssets'
    | 'requiredText'
    | 'brandSystem'
    | 'presenterReferences'
    | 'usePresenter'
    | 'presenterStrategy'
    | 'slideIndex'
  >,
): { prompt: string; negativePrompt: string } {
  const brand = pkg.brandSystem ?? DEFAULT_BOX_ABERTO_BRAND_SYSTEM;
  const assetList =
    pkg.availableAssets.length > 0
      ? pkg.availableAssets.map((ref, index) => `${index + 1}. ${ref.label ?? ref.role}`).join('\n')
      : 'Generate cinematic motorsport photography — pit lane, cars, track, boxes, tyres, telemetry mood.';

  const prompt = [
    'You are the Art Director of Box Aberto, a premium Brazilian motorsport media brand.',
    '',
    'You receive an editorial briefing, photographic references, brand identity, mandatory text, and optional presenter assets.',
    'Your function is NOT to illustrate a slide or fill an empty canvas.',
    'You create one premium motorsport magazine editorial frame (Instagram carousel 4:5) — a finished publishing piece with photography, texture, light, depth and atmosphere.',
    '',
    `Editorial frame ${pkg.slideIndex} briefing:`,
    pkg.editorialFrameBrief,
    '',
    'Brand identity (dominant — always lead with the organization):',
    `- Organization: ${brand.brand.name} — this name must dominate headlines, overlays and brand presence`,
    `- Box Aberto red: ${brand.brand.primaryColor} — visible as bar, gradient, glow, frame or callout`,
    `- Dark editorial background: ${brand.brand.backgroundDark}`,
    `- Mood: ${brand.visualLanguage.mood}`,
    `- Texture: ${brand.visualLanguage.texture}`,
    `- Typography: ${brand.visualLanguage.typography}`,
    `- Never let ${brand.visualLanguage.avoidPrimaryColors.join('/')} dominate`,
    '',
    'Available reference assets (choose hero, secondary, background, foreground layers):',
    assetList,
    '',
    `Mandatory text (large, legible, integrated in design, never cropped): "${pkg.requiredText}"`,
    '',
    `Full copy for this frame:\n"${pkg.slideText}"`,
    '',
    `Presenter strategy: ${formatPresenterStrategy(pkg.presenterStrategy)}`,
    pkg.usePresenter && pkg.presenterReferences.length > 0
      ? [
          'Maya Tavares (Box Aberto editorial analyst): use official references only.',
          'Maya must not dominate the composition.',
          'She is the editorial analyst, not the main subject.',
          'Use her as a small presenter/commentator element unless HERO_PRESENTER is explicitly requested.',
          'The motorsport story, source images and editorial message must remain the visual priority.',
          'Do not make the image look like a YouTube thumbnail.',
          'Do not make Maya look like an influencer.',
          'Do not make Maya full body unless requested.',
          'Prefer bust, shoulder-up, picture-in-picture or small commentator frame.',
          `Target presenter footprint: ~${pkg.presenterStrategy.sizePercent ?? pkg.presenterStrategy.approximateSizePercent}% of the frame.`,
          `Pose: ${pkg.presenterStrategy.pose ?? 'analytical_neutral'} — avoid exaggerated open arms, fashion poses or performative smiles.`,
          `Expression: ${pkg.presenterStrategy.expression ?? 'analytical_neutral'} — subtle and analytical only.`,
          'Never use her name as the slide headline. Box Aberto is the primary brand on every frame.',
        ].join('\n')
      : 'No creator/presenter in this frame — Box Aberto editorial photography and typography only.',
    '',
    'Composition rules:',
    '- EVERY frame must have photography, cinematic imagery, or rich motorsport atmosphere',
    '- NEVER produce a blank canvas with only typography',
    '- NEVER produce a simple text-on-solid-background template',
    '- Layer, crop, frame, darken, blur and integrate references professionally',
    '- Explanatory frames still use real photography and editorial depth — not diagram-only layouts',
    '- Red Box Aberto accents mandatory',
    '- No fake logos, no invented data, no childish graphics',
    '',
    ...brand.rules.map((rule) => `- ${rule}`),
  ].join('\n');

  const negativePrompt = [
    'blank canvas',
    'empty background',
    'solid color only',
    'text only slide',
    'plain template',
    'white background slide',
    'powerpoint layout',
    'blurry text',
    'cropped text',
    'illegible typography',
    'fake logo',
    'invented chart numbers',
    'childish drawing',
    'diagram only',
    'dominant blue palette',
    'dominant teal palette',
    'generic template',
    'amateur layout',
    'TV news anchor',
    'news desk',
    'presenter name as headline',
    'Maya Tavares as title text',
    'journalist broadcast',
    'YouTube thumbnail',
    'influencer pose',
    'open arms gesture',
    'exaggerated smile',
    'fashion pose',
    'full body presenter',
    'dominant presenter',
    'presenter covering headline',
  ].join(', ');

  return { prompt, negativePrompt };
}

export function buildCreativePackages(input: {
  editorialPackageId: string;
  editorialTitle: string;
  editorialFormat: string;
  script: SlideScriptContext[];
  slideArtDirections: SlideArtDirection[];
  compositions: SlideComposition[];
  selectedAssets: Array<{
    slideIndex: number;
    selectedAssets: Array<{
      assetId: string;
      fileName: string;
      localPath: string;
      sourceUrl: string;
      alt?: string | null;
    }>;
    reason: string;
  }>;
  allMediaAssets: PackageMediaAsset[];
  presenterDataset: PresenterDataset | null;
  presenterEditorialAssetPath?: string | null;
  storageRoot: string;
  brandSystem?: BrandSystem;
}): CreativePackage[] {
  const brand = input.brandSystem ?? DEFAULT_BOX_ABERTO_BRAND_SYSTEM;
  const brandGuidelines = brandSystemToGuidelines(brand);
  const totalSlides = input.compositions.length;

  return input.compositions.map((composition) => {
    const slide = input.script.find((entry) => entry.index === composition.slideIndex);
    const direction = input.slideArtDirections.find(
      (entry) => entry.slideIndex === composition.slideIndex,
    );
    const selection = input.selectedAssets.find((entry) => entry.slideIndex === composition.slideIndex);
    const headline = composition.textBlocks.find((block) => block.role === 'headline')?.text ?? '';
    const body = composition.textBlocks.find((block) => block.role === 'body')?.text ?? '';
    const slideText = [headline, body].filter(Boolean).join('\n');
    const requiredText = headline || slideText.slice(0, 120);

    const presenterStrategy =
      composition.presenterStrategy ??
      ({
        mode: 'NO_PRESENTER',
        reason: 'No presenter strategy planned',
        presenterId: null,
        expression: null,
        pose: null,
        placement: null,
        position: null,
        approximateSizePercent: 0,
        sizePercent: 0,
        allowedSlide: false,
        priority: 'content-first',
        mustNotCover: [],
      } as const);

    const availableAssets = collectFrameAssetPool({
      storageRoot: input.storageRoot,
      slideIndex: composition.slideIndex,
      slideSelection: selection,
      allMediaAssets: input.allMediaAssets,
    });

    const selectedSourceImages = availableAssets;

    let usePresenter = composition.usePresenter && presenterStrategy.mode !== 'NO_PRESENTER';
    let effectiveStrategy = presenterStrategy;

    if (usePresenter && !input.presenterDataset?.canUsePresenter) {
      usePresenter = false;
      effectiveStrategy = {
        ...presenterStrategy,
        mode: 'NO_PRESENTER',
        reason: 'Presenter blocked — missing official identity references',
      };
    }

    if (
      usePresenter &&
      effectiveStrategy.mode !== 'NO_PRESENTER' &&
      !input.presenterEditorialAssetPath
    ) {
      throw new Error(
        `Slide ${composition.slideIndex}: presenter editorial asset is required but missing`,
      );
    }

    const presenterReferences =
      usePresenter && input.presenterDataset?.canUsePresenter
        ? [
            ...(input.presenterEditorialAssetPath
              ? [
                  {
                    path: input.presenterEditorialAssetPath,
                    role: 'presenter_identity' as const,
                    label: 'maya-editorial-asset',
                  },
                ]
              : []),
            ...(input.presenterDataset.identityReferencePaths[0]
              ? [
                  {
                    path: input.presenterDataset.identityReferencePaths[0]!,
                    role: 'presenter_identity' as const,
                    label: 'maya-ref-1',
                  },
                ]
              : []),
          ]
        : [];

    const approvedMemory =
      usePresenter && input.presenterDataset?.approvedMemoryPaths.length
        ? input.presenterDataset.approvedMemoryPaths.map((path, index) => ({
            path,
            role: 'approved_memory' as const,
            label: `approved-${index + 1}`,
          }))
        : [];

    const referenceImagePaths = [
      ...selectedSourceImages.map((ref) => ref.path),
      ...presenterReferences.map((ref) => ref.path),
      ...approvedMemory.map((ref) => ref.path),
    ];

    const editorialFrameBrief = direction
      ? buildEditorialFrameBrief({
          slide,
          direction,
          slideIndex: composition.slideIndex,
          totalSlides,
          assetLabels: availableAssets.map((ref) => ref.label ?? 'asset'),
          presenterStrategy: effectiveStrategy,
        })
      : 'Premium motorsport editorial frame with full photographic composition.';

    const visualGoal = editorialFrameBrief;

    const layoutIntent = [
      'EDITORIAL_FRAME',
      composition.redDesignElement ?? 'Box Aberto red accent',
      composition.textZone ?? 'integrated typography',
      composition.visualElements.join(', '),
    ].join(' — ');

    const narrativeContext = [
      `Editorial: ${input.editorialTitle}`,
      `Format: ${input.editorialFormat}`,
      slide?.claim ? `Claim: ${slide.claim}` : '',
      selection?.reason ?? '',
      editorialFrameBrief,
    ]
      .filter(Boolean)
      .join('. ');

    const basePackage: CreativePackage = {
      editorialPackageId: input.editorialPackageId,
      slideIndex: composition.slideIndex,
      slideText,
      slideRole: slide?.role ?? 'editorial-frame',
      narrativeContext,
      visualGoal,
      requiredText,
      selectedSourceImages,
      availableAssets,
      editorialFrameBrief,
      presenterReferences,
      styleReferences: [],
      brandGuidelines,
      brandSystem: brand,
      layoutIntent,
      prompt: '',
      negativePrompt: '',
      referenceImagePaths,
      outputFormat: 'png',
      generationMode: 'GENERATE_FINAL_SLIDE',
      usePresenter,
      presenterId: usePresenter ? composition.presenterId : null,
      presenterStrategy: effectiveStrategy,
      metadata: {
        assetSelectionReason: selection?.reason,
        redDesignElement: composition.redDesignElement,
        brandColorUsage: composition.brandColorUsage,
        editorialFrame: true,
        referenceCounts: {
          source: selectedSourceImages.length,
          presenter: presenterReferences.length,
          approvedMemory: approvedMemory.length,
          total: referenceImagePaths.length,
        },
      },
    };

    const built = composition.layoutBlueprint
      ? translateBlueprintToPrompt({
          blueprint: composition.layoutBlueprint,
          slideText,
          requiredText,
          availableAssets,
          brandSystem: brand,
          usePresenter,
        })
      : buildImagePrompt(basePackage);
    return {
      ...basePackage,
      prompt: built.prompt,
      negativePrompt: built.negativePrompt,
      metadata: {
        ...basePackage.metadata,
        strategy: composition.layoutBlueprint ? 'layout-blueprint-v3' : 'editorial-frame-art-direction',
        layoutBlueprint: composition.layoutBlueprint,
      },
    };
  });
}
