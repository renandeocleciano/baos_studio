import { describe, expect, it } from 'vitest';
import { selectSlideAssets } from './asset-selector/select-slide-assets';
import { planSlideCompositions } from './composition-planner/plan-slide-compositions';
import { composeSlidePrompts } from './prompt-composer/compose-slide-prompts';
import { buildCreativePackages } from './creative-package/build-creative-packages';
import { runQualityGate } from './quality-gate/run-quality-gate';
import type { PresenterDataset, PresenterDatasetContext } from './presenter/presenter-dataset-loader';
import type { SlideScriptContext } from './types';

const slideScript = (index: number, body: string): SlideScriptContext => ({
  index,
  body,
  claim: 'Grounded claim',
});

const baseProfile = {
  id: 'maya-tavares',
  displayName: 'Maya Tavares',
  version: '1.0',
  role: 'presenter',
  company: 'Box Aberto',
  language: 'pt-BR',
  identityLock: true,
  configPath: 'configs/organizations/box-aberto/presenters/maya-tavares',
  storagePath: 'storage/organizations/box-aberto/presenters/maya-tavares',
  identityReferences: ['references/ref-01.png'],
  visualMemory: {
    enabled: true,
    generatedPath: 'memory/generated',
    approvedPath: 'memory/approved',
    rejectedPath: 'memory/rejected',
    metadataPath: 'memory/metadata',
    useApprovedAsFutureReferences: true,
  },
  defaults: {
    expression: 'analytical',
    pose: 'explaining',
    outfit: 'black-technical-jacket',
    environment: 'studio-gray',
    aspectRatio: '4:5',
  },
  rules: {
    neverInventPresenter: true,
    requireIdentityReferences: true,
    neverGenerateText: true,
    neverGenerateLogo: true,
    preserveIdentity: true,
  },
};

const emptyPresenterContext: PresenterDatasetContext = {
  profile: { id: 'maya-tavares', defaults: baseProfile.defaults },
  hasIdentityReferences: false,
  canUsePresenter: false,
  missingReferences: ['references/ref-01.png'],
};

const validPresenter: PresenterDataset = {
  profile: baseProfile,
  promptTemplate: 'Use official identity references. Never generate text.',
  configDir: '/configs/maya',
  storageDir: '/storage/maya',
  identityReferencePaths: ['/configs/maya/references/ref-01.png'],
  approvedMemoryPaths: [],
  missingReferences: [],
  hasIdentityReferences: true,
  canUsePresenter: true,
};

describe('creative engine', () => {
  it('prefers real news images over generation', () => {
    const selected = selectSlideAssets({
      script: [slideScript(1, 'Russell wins Australian GP')],
      slideArtDirections: [
        {
          slideIndex: 1,
          visualApproach: 'VERIFIED_MEDIA',
          shotType: 'News photo',
          subject: 'Russell',
          background: 'track',
          referenceImageRequired: true,
          imagePrompt: 'Use source',
        },
      ],
      mediaAssets: [
        {
          id: 'asset-1',
          fileName: 'russell-wins.jpg',
          localPath: 'media/russell-wins.jpg',
          sourceUrl: 'https://example.com/article',
          alt: 'Russell wins',
        },
      ],
      sources: [],
    });

    expect(selected[0]?.primaryAssetId).toBe('asset-1');
    expect(selected[0]?.assetRole).toBe('HERO_SOURCE_IMAGE');
    expect(selected[0]?.usedAssetIds).toEqual(['asset-1']);
  });

  it('does not enable presenter without valid dataset', () => {
    const compositions = planSlideCompositions({
      script: [slideScript(1, 'Headline\nBody')],
      slideArtDirections: [
        {
          slideIndex: 1,
          visualApproach: 'PRESENTER_EXPLAINER',
          shotType: 'Presenter',
          subject: 'Maya',
          background: 'studio',
          referenceImageRequired: false,
          imagePrompt: 'Presenter',
        },
      ],
      selectedAssets: [],
      presenterDataset: emptyPresenterContext,
    });

    expect(compositions[0]?.usePresenter).toBe(false);
    expect(compositions[0]?.generationMode).toBe('GENERATE_FINAL_SLIDE');
  });

  it('uses prompt-template and official references for presenter prompts', () => {
    const compositions = planSlideCompositions({
      script: [slideScript(1, 'Headline\nBody')],
      slideArtDirections: [
        {
          slideIndex: 1,
          visualApproach: 'PRESENTER_EXPLAINER',
          shotType: 'Presenter',
          subject: 'Maya',
          background: 'studio',
          referenceImageRequired: false,
          imagePrompt: 'Presenter',
        },
      ],
      selectedAssets: [],
      presenterDataset: {
        profile: { id: 'maya-tavares', defaults: baseProfile.defaults },
        hasIdentityReferences: true,
        canUsePresenter: true,
      },
    });

    const prompts = composeSlidePrompts({
      compositions,
      selectedAssets: [],
      presenterDataset: validPresenter,
      storageRoot: '/tmp',
    });

    expect(prompts[0]?.prompt).toContain('Use official identity references');
    expect(prompts[0]?.referenceImagePaths).toContain('/configs/maya/references/ref-01.png');
    expect(prompts[0]?.prompt.toLowerCase()).toContain('expression:');
  });

  it('blocks presenter prompt without official references', () => {
    const prompts = composeSlidePrompts({
      compositions: [
        {
          slideIndex: 1,
          layoutType: 'PRESENTER_LEFT_TEXT_RIGHT',
          usePresenter: true,
          presenterId: 'maya-tavares',
          presenterExpression: 'analytical',
          presenterPose: 'explaining',
          presenterPosition: 'left',
          useSourceImage: false,
          sourceImageId: null,
          backgroundType: 'studio',
          textBlocks: [],
          safeAreas: { top: 120, right: 80, bottom: 180, left: 80 },
          visualElements: [],
          generationMode: 'GENERATE_FINAL_SLIDE',
        },
      ],
      selectedAssets: [],
      presenterDataset: {
        ...validPresenter,
        canUsePresenter: false,
        identityReferencePaths: [],
        missingReferences: ['references/ref-01.png'],
      },
      storageRoot: '/tmp',
    });

    expect(prompts[0]?.prompt).toBe('');
    expect(prompts[0]?.metadata?.blocked).toBe(true);
  });

  it('plans every frame as EDITORIAL_FRAME with GPT generation', () => {
    const compositions = planSlideCompositions({
      script: [
        { ...slideScript(1, 'Headline'), role: 'opening' },
        { ...slideScript(2, 'Strategy\nBody'), role: 'development' },
        { ...slideScript(3, 'CTA'), role: 'conclusion' },
      ],
      slideArtDirections: [
        {
          slideIndex: 1,
          visualApproach: 'VERIFIED_MEDIA',
          shotType: 'News',
          subject: 'Russell',
          background: 'track',
          referenceImageRequired: true,
          imagePrompt: 'Hero',
        },
        {
          slideIndex: 2,
          visualApproach: 'INFOGRAPHIC',
          shotType: 'Strategy',
          subject: 'Pit strategy',
          background: 'paddock',
          referenceImageRequired: false,
          imagePrompt: 'Explain battle',
        },
        {
          slideIndex: 3,
          visualApproach: 'EDITORIAL_TEXT',
          shotType: 'CTA',
          subject: 'Audience',
          background: 'dark',
          referenceImageRequired: false,
          imagePrompt: 'Question',
        },
      ],
      selectedAssets: [],
      presenterDataset: {
        profile: { id: 'maya-tavares', defaults: baseProfile.defaults },
        hasIdentityReferences: true,
        canUsePresenter: true,
      },
    });

    expect(compositions.every((entry) => entry.layoutType === 'EDITORIAL_FRAME')).toBe(true);
    expect(compositions.every((entry) => entry.generationMode === 'GENERATE_FINAL_SLIDE')).toBe(
      true,
    );
    expect(compositions.some((entry) => entry.generationMode === 'SVG_INFOGRAPHIC')).toBe(false);
    const mayaSlides = compositions.filter((entry) => entry.usePresenter);
    expect(mayaSlides.length).toBeLessThanOrEqual(2);
    expect(compositions[1]?.presenterStrategy?.mode).toBe('NO_PRESENTER');
  });

  it('builds art-director prompt forbidding empty canvas', () => {
    const packages = buildCreativePackages({
      editorialPackageId: '11111111-1111-4111-8111-111111111111',
      editorialTitle: 'Pit strategy',
      editorialFormat: 'EXPLAINER',
      slideArtDirections: [
        {
          slideIndex: 1,
          visualApproach: 'INFOGRAPHIC',
          shotType: 'Strategy',
          subject: 'Norris pit stop',
          background: 'boxes',
          referenceImageRequired: false,
          imagePrompt: 'Explain',
        },
      ],
      script: [{ ...slideScript(1, 'Explain the battle'), role: 'development' }],
      compositions: planSlideCompositions({
        script: [{ ...slideScript(1, 'Explain the battle'), role: 'development' }],
        slideArtDirections: [
          {
            slideIndex: 1,
            visualApproach: 'INFOGRAPHIC',
            shotType: 'Strategy',
            subject: 'Norris pit stop',
            background: 'boxes',
            referenceImageRequired: false,
            imagePrompt: 'Explain',
          },
        ],
        selectedAssets: [],
        presenterDataset: {
          profile: { id: 'maya-tavares', defaults: baseProfile.defaults },
          hasIdentityReferences: true,
          canUsePresenter: true,
        },
      }),
      selectedAssets: [],
      allMediaAssets: [
        {
          id: 'asset-1',
          fileName: 'pit.jpg',
          localPath: 'media/pit.jpg',
          sourceUrl: 'https://example.com/pit',
          alt: 'Pit stop',
        },
      ],
      presenterDataset: validPresenter,
      presenterEditorialAssetPath: '/configs/maya/references/generated/maya-editorial-asset.png',
      storageRoot: '/tmp/storage',
    });

    expect(packages[0]?.prompt).toContain('Art Director');
    expect(packages[0]?.prompt.toLowerCase()).toContain('never produce a blank canvas');
    expect(packages[0]?.availableAssets.length).toBeGreaterThan(0);
    expect(packages[0]?.generationMode).toBe('GENERATE_FINAL_SLIDE');
  });

  it('builds F.4 editorial signature prompt when Maya is used', () => {
    const slideArtDirections = [1, 2, 3, 4, 5].map((slideIndex) => ({
      slideIndex,
      visualApproach: slideIndex === 1 ? 'VERIFIED_MEDIA' as const : 'INFOGRAPHIC' as const,
      shotType: 'Editorial',
      subject: 'F1 strategy',
      background: 'paddock',
      referenceImageRequired: false,
      imagePrompt: 'Editorial',
    }));
    const script = [1, 2, 3, 4, 5].map((index) => ({
      ...slideScript(index, `Slide ${index}`),
      role: index === 1 ? 'opening' as const : index === 5 ? 'conclusion' as const : 'development' as const,
    }));
    const compositions = planSlideCompositions({
      script,
      slideArtDirections,
      selectedAssets: [],
      presenterDataset: {
        profile: { id: 'maya-tavares', defaults: baseProfile.defaults },
        hasIdentityReferences: true,
        canUsePresenter: true,
      },
    });

    const packages = buildCreativePackages({
      editorialPackageId: '11111111-1111-4111-8111-111111111111',
      editorialTitle: 'Pit strategy',
      editorialFormat: 'EXPLAINER',
      slideArtDirections,
      script,
      compositions,
      selectedAssets: [],
      allMediaAssets: [],
      presenterDataset: validPresenter,
      presenterEditorialAssetPath: '/configs/maya/references/generated/maya-editorial-asset.png',
      storageRoot: '/tmp/storage',
    });

    const openingPackage = packages.find((entry) => entry.slideIndex === 1);
    expect(openingPackage?.usePresenter).toBe(true);
    expect(openingPackage?.prompt).toContain('Maya must not dominate the composition');
    expect(openingPackage?.prompt).toContain('YouTube thumbnail');
    expect(openingPackage?.negativePrompt).toContain('influencer pose');
    expect(packages.filter((entry) => entry.usePresenter).length).toBeLessThanOrEqual(2);
  });

  it('fails presenter slides without official references', () => {
    const result = runQualityGate({
      slideIndex: 1,
      composition: {
        slideIndex: 1,
        layoutType: 'PRESENTER_LEFT_TEXT_RIGHT',
        usePresenter: true,
        presenterId: 'maya-tavares',
        presenterExpression: 'analytical',
        presenterPose: 'explaining',
        presenterPosition: 'left',
        useSourceImage: false,
        sourceImageId: null,
        backgroundType: 'studio',
        textBlocks: [],
        safeAreas: { top: 120, right: 80, bottom: 180, left: 80 },
        visualElements: [],
        generationMode: 'GENERATE_FINAL_SLIDE',
        presenterStrategy: {
          mode: 'COMMENTATOR_WINDOW',
          reason: 'Opening commentator window for test',
          presenterId: 'maya-tavares',
          expression: 'analytical_neutral',
          pose: 'arms_relaxed',
          placement: 'bottom-right',
          position: 'bottom-right',
          approximateSizePercent: 14,
          sizePercent: 14,
          allowedSlide: true,
          priority: 'content-first',
          mustNotCover: ['headline typography'],
        },
      },
      selection: undefined,
      width: 1080,
      height: 1350,
      presenterReferencesAvailable: false,
      presenterReferencesSent: 0,
      usedSourceImage: true,
      generationMode: 'GENERATE_FINAL_SLIDE',
    });

    expect(result.status).toBe('FAILED');
    expect(result.issues.some((i) => i.includes('identity references'))).toBe(true);
  });

  it('fails when GPT composition omits Maya on presenter slides', () => {
    const result = runQualityGate({
      slideIndex: 2,
      composition: {
        slideIndex: 2,
        layoutType: 'EDITORIAL_FRAME',
        usePresenter: true,
        presenterId: 'maya-tavares',
        presenterExpression: 'analytical',
        presenterPose: 'explaining',
        presenterPosition: 'right',
        useSourceImage: true,
        sourceImageId: 'asset-1',
        backgroundType: 'generated',
        textBlocks: [],
        safeAreas: { top: 120, right: 80, bottom: 180, left: 80 },
        visualElements: ['presenter'],
        generationMode: 'GENERATE_FINAL_SLIDE',
        presenterStrategy: {
          mode: 'COMMENTATOR_WINDOW',
          reason: 'Opening commentator window for test',
          presenterId: 'maya-tavares',
          expression: 'analytical_neutral',
          pose: 'arms_relaxed',
          placement: 'bottom-right',
          position: 'bottom-right',
          approximateSizePercent: 14,
          sizePercent: 14,
          allowedSlide: true,
          priority: 'content-first',
          mustNotCover: ['headline typography'],
        },
      },
      selection: undefined,
      width: 1080,
      height: 1350,
      presenterReferencesAvailable: true,
      presenterReferencesSent: 3,
      usedSourceImage: true,
      generationMode: 'GENERATE_FINAL_SLIDE',
      visualMemorySaved: true,
      presenterOmissionDetected: true,
      requestedPresenterMode: 'COMMENTATOR_WINDOW',
    });

    expect(result.status).toBe('FAILED');
    expect(result.issues.some((i) => i.includes('did not integrate Maya'))).toBe(true);
  });
});
