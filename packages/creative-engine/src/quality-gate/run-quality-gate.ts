import type {
  FinalSlideAssetStatus,
  PresenterStrategyMode,
  SelectedSlideAssets,
  SlideComposition,
} from '@baos/domain';
import { CAROUSEL_HEIGHT, CAROUSEL_WIDTH } from '../paths';
import { maxSizePercentForMode } from '../presenter/presenter-strategy-policy';
import { detectRedPresenceInImage } from './analyze-slide-image';

export interface CreativeQualityAssessment {
  redPresenceDetected: boolean;
  textFullyVisible: boolean;
  presenterUsedAsRequested: boolean;
  sourceImageUsed: boolean;
  duplicatedSourceImageWarning: boolean;
  brandConsistencyScore: number;
  layoutQualityScore: number;
  presenterDominanceScore: number;
  presenterCompetesWithContent: boolean;
  presenterTooLarge: boolean;
  presenterAppearsTooOften: boolean;
  presenterPoseRepetitive: boolean;
  youtubeThumbnailRisk: boolean;
  needsReviewReasons: string[];
}

export interface QualityGateInput {
  slideIndex: number;
  composition: SlideComposition;
  selection: SelectedSlideAssets | undefined;
  width: number;
  height: number;
  presenterReferencesAvailable: boolean;
  presenterReferencesSent: number;
  usedSourceImage: boolean;
  generationMode: string;
  requiredText?: string;
  visualMemorySaved?: boolean;
  referenceImagesSent?: number;
  baseImageReuseCount?: number;
  slideIsEmpty?: boolean;
  imageBuffer?: Buffer;
  primaryBrandColor?: string;
  requestedPresenterMode?: PresenterStrategyMode;
  presenterOmissionDetected?: boolean;
  presenterDominanceScore?: number;
  presenterCenterDominanceScore?: number;
}

export interface QualityGateResult {
  status: FinalSlideAssetStatus;
  issues: string[];
  assessment: CreativeQualityAssessment;
}

function buildAssessment(
  issues: string[],
  partial: Partial<CreativeQualityAssessment>,
): CreativeQualityAssessment {
  const needsReviewReasons = [...issues];
  return {
    redPresenceDetected: partial.redPresenceDetected ?? false,
    textFullyVisible: partial.textFullyVisible ?? true,
    presenterUsedAsRequested: partial.presenterUsedAsRequested ?? true,
    sourceImageUsed: partial.sourceImageUsed ?? false,
    duplicatedSourceImageWarning: partial.duplicatedSourceImageWarning ?? false,
    brandConsistencyScore: partial.brandConsistencyScore ?? 0.5,
    layoutQualityScore: partial.layoutQualityScore ?? 0.5,
    presenterDominanceScore: partial.presenterDominanceScore ?? 0,
    presenterCompetesWithContent: partial.presenterCompetesWithContent ?? false,
    presenterTooLarge: partial.presenterTooLarge ?? false,
    presenterAppearsTooOften: partial.presenterAppearsTooOften ?? false,
    presenterPoseRepetitive: partial.presenterPoseRepetitive ?? false,
    youtubeThumbnailRisk: partial.youtubeThumbnailRisk ?? false,
    needsReviewReasons,
  };
}

function visualShareLimitForMode(mode: PresenterStrategyMode): number {
  return maxSizePercentForMode(mode) / 100;
}

export function runQualityGate(input: QualityGateInput): QualityGateResult {
  const issues: string[] = [];
  const needsReviewReasons: string[] = [];

  if (input.slideIsEmpty) {
    const assessment = buildAssessment(['Slide output is empty'], {
      textFullyVisible: false,
      brandConsistencyScore: 0,
      layoutQualityScore: 0,
    });
    return { status: 'FAILED', issues: assessment.needsReviewReasons, assessment };
  }

  if (input.width !== CAROUSEL_WIDTH || input.height !== CAROUSEL_HEIGHT) {
    issues.push(
      `Invalid aspect ratio ${input.width}x${input.height}, expected ${CAROUSEL_WIDTH}x${CAROUSEL_HEIGHT}`,
    );
  }

  const requestedPresenter =
    input.requestedPresenterMode ??
    input.composition.presenterStrategy?.mode ??
    (input.composition.usePresenter ? 'COMMENTATOR_WINDOW' : 'NO_PRESENTER');

  const presenterRequested = requestedPresenter !== 'NO_PRESENTER';
  const strategy = input.composition.presenterStrategy;
  let presenterDominanceScore = input.presenterDominanceScore ?? 0;
  let presenterCenterDominanceScore = input.presenterCenterDominanceScore ?? 0;
  let presenterTooLarge = false;
  let presenterCompetesWithContent = false;
  let youtubeThumbnailRisk = false;

  if (presenterRequested && strategy) {
    const plannedSize = strategy.sizePercent ?? strategy.approximateSizePercent;
    const maxSize = maxSizePercentForMode(strategy.mode);
    if (plannedSize > maxSize) {
      presenterTooLarge = true;
      needsReviewReasons.push('presenterSizePercent exceeds mode limit');
    }
    if (!strategy.reason?.trim()) {
      needsReviewReasons.push('Maya used without a clear editorial reason');
    }
  }

  if (presenterRequested) {
    if (!input.composition.presenterId) {
      issues.push('Presenter slide missing presenterId');
    }
    if (!input.presenterReferencesAvailable) {
      issues.push('Presenter requested without official PresenterDataset identity references');
      const assessment = buildAssessment(issues, {
        presenterUsedAsRequested: false,
        brandConsistencyScore: 0.2,
        layoutQualityScore: 0.2,
      });
      return { status: 'FAILED', issues, assessment };
    }
    if (input.presenterReferencesSent === 0) {
      issues.push('Maya was requested but no presenter references were sent to the image provider');
      const assessment = buildAssessment(issues, {
        presenterUsedAsRequested: false,
        brandConsistencyScore: 0.2,
        layoutQualityScore: 0.2,
      });
      return { status: 'FAILED', issues, assessment };
    }
    if (input.presenterOmissionDetected) {
      issues.push('Validation error: GPT Images composition did not integrate Maya as requested');
      const assessment = buildAssessment(issues, {
        presenterUsedAsRequested: false,
        brandConsistencyScore: 0.2,
        layoutQualityScore: 0.2,
      });
      return { status: 'FAILED', issues, assessment };
    }
    if (!input.visualMemorySaved) {
      issues.push('Presenter slide generated without saving visual memory');
      const assessment = buildAssessment(issues, {
        presenterUsedAsRequested: false,
        brandConsistencyScore: 0.3,
        layoutQualityScore: 0.3,
      });
      return { status: 'FAILED', issues, assessment };
    }
  }

  const duplicatedSourceImageWarning = (input.baseImageReuseCount ?? 0) > 2;
  if (duplicatedSourceImageWarning) {
    issues.push('Same base source image reused on more than 2 slides');
    needsReviewReasons.push('duplicated source image across carousel');
  }

  if (
    input.selection?.primaryAssetId &&
    input.selection.assetRole !== 'NONE' &&
    !input.usedSourceImage &&
    input.composition.generationMode !== 'SVG_INFOGRAPHIC'
  ) {
    issues.push('Source media was available but not used in final composition');
    needsReviewReasons.push('source image not integrated');
  }

  const textFullyVisible = Boolean(input.requiredText?.trim());
  if (!textFullyVisible && input.generationMode === 'GENERATE_FINAL_SLIDE') {
    issues.push('Required slide text missing from creative package');
    needsReviewReasons.push('text may be missing or cropped');
  }

  if (
    input.generationMode === 'GENERATE_FINAL_SLIDE' &&
    (input.referenceImagesSent ?? 0) === 0
  ) {
    issues.push('Editorial frame generated without visual reference images — high risk of empty canvas');
    needsReviewReasons.push('no reference images sent');
  }

  let redPresenceDetected = Boolean(input.composition.redDesignElement);
  if (input.imageBuffer) {
    const scan = detectRedPresenceInImage(
      input.imageBuffer,
      input.primaryBrandColor ?? '#E10600',
    );
    redPresenceDetected = scan.detected || redPresenceDetected;
  }

  if (!redPresenceDetected && input.generationMode === 'GENERATE_FINAL_SLIDE') {
    issues.push('Box Aberto red not detected as a visible design element');
    needsReviewReasons.push('missing institutional red accent');
  }

  if (presenterRequested && input.imageBuffer && strategy) {
    presenterDominanceScore = input.presenterDominanceScore ?? presenterDominanceScore;
    presenterCenterDominanceScore =
      input.presenterCenterDominanceScore ?? presenterCenterDominanceScore;

    const visualLimit = visualShareLimitForMode(strategy.mode);
    if (presenterDominanceScore > visualLimit) {
      presenterTooLarge = true;
      needsReviewReasons.push('presenter visually too large for planned mode');
    }
    if (presenterCenterDominanceScore > 0.08 && strategy.mode !== 'HERO_PRESENTER') {
      presenterCompetesWithContent = true;
      needsReviewReasons.push('presenter covers or competes with primary content');
    }
    if (
      presenterCenterDominanceScore > 0.12 ||
      (strategy.mode === 'HERO_PRESENTER' && presenterCenterDominanceScore > 0.18) ||
      presenterDominanceScore > 0.2
    ) {
      youtubeThumbnailRisk = true;
      needsReviewReasons.push('composition resembles YouTube thumbnail');
    }
  }

  const sourceImageUsed = input.usedSourceImage;
  const brandConsistencyScore = redPresenceDetected
    ? duplicatedSourceImageWarning
      ? 0.7
      : 0.9
    : 0.4;
  const layoutQualityScore =
    issues.length === 0 ? 0.9 : issues.some((issue) => issue.includes('generic')) ? 0.35 : 0.65;

  if (presenterRequested && !input.visualMemorySaved && input.generationMode !== 'SVG_INFOGRAPHIC') {
    needsReviewReasons.push('Maya requested but visual memory not confirmed');
  }

  const assessment = buildAssessment([...issues, ...needsReviewReasons], {
    redPresenceDetected,
    textFullyVisible,
    presenterUsedAsRequested: presenterRequested ? input.presenterReferencesSent > 0 : true,
    sourceImageUsed,
    duplicatedSourceImageWarning,
    brandConsistencyScore,
    layoutQualityScore,
    presenterDominanceScore,
    presenterCompetesWithContent,
    presenterTooLarge,
    presenterAppearsTooOften: false,
    presenterPoseRepetitive: false,
    youtubeThumbnailRisk,
    needsReviewReasons: [...new Set([...issues, ...needsReviewReasons])],
  });

  if (input.composition.generationMode === 'SVG_INFOGRAPHIC') {
    return {
      status: issues.length > 0 ? 'NEEDS_REVIEW' : 'GENERATED',
      issues,
      assessment,
    };
  }

  if (issues.some((issue) => issue.includes('without official') || issue.includes('without saving visual memory') || issue.includes('did not integrate Maya'))) {
    return { status: 'FAILED', issues, assessment };
  }

  if (issues.length > 0 || needsReviewReasons.length > 0) {
    return { status: 'NEEDS_REVIEW', issues: assessment.needsReviewReasons, assessment };
  }

  return { status: 'GENERATED', issues, assessment };
}
