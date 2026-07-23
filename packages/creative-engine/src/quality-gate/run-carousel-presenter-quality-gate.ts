import type { PresenterStrategyMode, SlideComposition } from '@baos/domain';
import { MAX_MAYA_SLIDES_PER_CAROUSEL } from '../presenter/presenter-strategy-policy';

export interface CarouselPresenterAssessment {
  presenterAppearsTooOften: boolean;
  presenterPoseRepetitive: boolean;
  mayaSlideCount: number;
  presenterDominanceScore: number;
  presenterCompetesWithContent: boolean;
  youtubeThumbnailRisk: boolean;
  needsReviewReasons: string[];
}

export function runCarouselPresenterQualityGate(input: {
  compositions: SlideComposition[];
  slideDominanceScores?: Map<number, number>;
  slideCenterDominanceScores?: Map<number, number>;
}): CarouselPresenterAssessment {
  const needsReviewReasons: string[] = [];
  const presenterSlides = input.compositions.filter(
    (composition) =>
      composition.usePresenter && composition.presenterStrategy?.mode !== 'NO_PRESENTER',
  );
  const mayaSlideCount = presenterSlides.length;

  if (mayaSlideCount > MAX_MAYA_SLIDES_PER_CAROUSEL) {
    needsReviewReasons.push('Maya appears on more than 2 slides in this carousel');
  }

  if (mayaSlideCount === input.compositions.length && input.compositions.length > 1) {
    needsReviewReasons.push('Maya used on every slide — content must lead the carousel');
  }

  const poses = presenterSlides
    .map((composition) => composition.presenterStrategy?.pose)
    .filter((pose): pose is string => Boolean(pose));
  const uniquePoses = new Set(poses);
  const presenterPoseRepetitive =
    poses.length > 1 && uniquePoses.size === 1 && poses[0] === 'explaining';
  if (presenterPoseRepetitive) {
    needsReviewReasons.push('Presenter pose is repetitive across carousel slides');
  }

  const unclearReasonSlides = presenterSlides.filter((composition) => {
    const reason = composition.presenterStrategy?.reason?.trim() ?? '';
    return reason.length < 12;
  });
  if (unclearReasonSlides.length > 0) {
    needsReviewReasons.push('Maya used without a clear editorial reason on one or more slides');
  }

  let presenterDominanceScore = 0;
  let presenterCompetesWithContent = false;
  let youtubeThumbnailRisk = false;

  for (const composition of presenterSlides) {
    const mode = composition.presenterStrategy?.mode ?? 'NO_PRESENTER';
    const dominance = input.slideDominanceScores?.get(composition.slideIndex) ?? 0;
    const centerDominance =
      input.slideCenterDominanceScores?.get(composition.slideIndex) ?? 0;
    presenterDominanceScore = Math.max(presenterDominanceScore, dominance);

    const maxVisualShare = visualShareLimitForMode(mode);
    if (dominance > maxVisualShare) {
      presenterCompetesWithContent = true;
      needsReviewReasons.push(
        `Slide ${composition.slideIndex}: presenter visually dominates content (${Math.round(dominance * 100)}%)`,
      );
    }

    if (centerDominance > 0.08 && mode !== 'HERO_PRESENTER') {
      presenterCompetesWithContent = true;
      needsReviewReasons.push(
        `Slide ${composition.slideIndex}: presenter competes with primary content in center frame`,
      );
    }

    if (
      centerDominance > 0.12 ||
      (mode === 'HERO_PRESENTER' && centerDominance > 0.18) ||
      dominance > 0.2
    ) {
      youtubeThumbnailRisk = true;
      needsReviewReasons.push(
        `Slide ${composition.slideIndex}: composition resembles a YouTube thumbnail`,
      );
    }
  }

  return {
    presenterAppearsTooOften: mayaSlideCount > MAX_MAYA_SLIDES_PER_CAROUSEL,
    presenterPoseRepetitive,
    mayaSlideCount,
    presenterDominanceScore,
    presenterCompetesWithContent,
    youtubeThumbnailRisk,
    needsReviewReasons: [...new Set(needsReviewReasons)],
  };
}

function visualShareLimitForMode(mode: PresenterStrategyMode): number {
  switch (mode) {
    case 'HERO_PRESENTER':
      return 0.25;
    case 'EDITORIAL_SIGNATURE':
      return 0.12;
    case 'COMMENTATOR_WINDOW':
    case 'PICTURE_IN_PICTURE':
      return 0.18;
    case 'BACKGROUND_ANALYST':
      return 0.16;
    default:
      return 0;
  }
}
