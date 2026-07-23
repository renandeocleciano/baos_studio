import type {
  PresenterPlacement,
  PresenterStrategy,
  PresenterStrategyMode,
  PresenterStrategyPriority,
  SlideArtDirection,
} from '@baos/domain';
import type { SlideScriptContext } from '../types';

export const MAYA_POSE_VARIANTS = [
  'analytical_neutral',
  'looking_at_camera',
  'looking_at_screen',
  'pointing_to_graph',
  'holding_tablet',
  'arms_relaxed',
  'half_profile',
  'listening',
  'explaining_subtle',
] as const;

export const MAYA_EXPRESSION_VARIANTS = [
  'analytical_neutral',
  'focused',
  'curious',
  'listening',
  'subtle_explanation',
] as const;

export const MAX_MAYA_SLIDES_PER_CAROUSEL = 2;

export interface PresenterSlideBlueprint {
  mode: PresenterStrategyMode;
  sizePercent: number;
  placement: PresenterPlacement;
  expression: string;
  pose: string;
  reason: string;
  priority: PresenterStrategyPriority;
  mustNotCover: string[];
}

export function maxSizePercentForMode(mode: PresenterStrategyMode): number {
  if (mode === 'NO_PRESENTER') return 0;
  if (mode === 'HERO_PRESENTER') return 25;
  return 18;
}

export function clampSizeForMode(mode: PresenterStrategyMode, sizePercent: number): number {
  const max = maxSizePercentForMode(mode);
  if (max === 0) return 0;
  return Math.min(Math.max(sizePercent, 1), max);
}

export function pickPresenterPose(slideIndex: number, mode: PresenterStrategyMode): string {
  if (mode === 'NO_PRESENTER') return '';
  if (mode === 'EDITORIAL_SIGNATURE') return 'analytical_neutral';
  if (mode === 'BACKGROUND_ANALYST') return 'looking_at_screen';
  return MAYA_POSE_VARIANTS[(slideIndex - 1) % MAYA_POSE_VARIANTS.length]!;
}

export function pickPresenterExpression(slideIndex: number, mode: PresenterStrategyMode): string {
  if (mode === 'NO_PRESENTER') return '';
  return MAYA_EXPRESSION_VARIANTS[(slideIndex + 1) % MAYA_EXPRESSION_VARIANTS.length]!;
}

export function buildPresenterStrategy(input: {
  mode: PresenterStrategyMode;
  reason: string;
  presenterId: string | null;
  slideIndex: number;
  sizePercent: number;
  placement: PresenterPlacement;
  priority: PresenterStrategyPriority;
  mustNotCover: string[];
  expression?: string;
  pose?: string;
}): PresenterStrategy {
  const sizePercent = clampSizeForMode(input.mode, input.sizePercent);
  const expression =
    input.expression ?? pickPresenterExpression(input.slideIndex, input.mode);
  const pose = input.pose ?? pickPresenterPose(input.slideIndex, input.mode);

  return {
    mode: input.mode,
    reason: input.reason,
    presenterId: input.presenterId,
    expression,
    pose,
    placement: input.placement,
    position: input.placement,
    approximateSizePercent: sizePercent,
    sizePercent,
    allowedSlide: input.mode !== 'NO_PRESENTER',
    priority: input.priority,
    mustNotCover: input.mustNotCover,
  };
}

export function noPresenterStrategy(reason: string): PresenterStrategy {
  return buildPresenterStrategy({
    mode: 'NO_PRESENTER',
    reason,
    presenterId: null,
    slideIndex: 0,
    sizePercent: 0,
    placement: 'bottom-right',
    priority: 'content-first',
    mustNotCover: [],
  });
}

const DEFAULT_MUST_NOT_COVER = [
  'headline typography',
  'primary news photography',
  'data callouts',
  'Box Aberto logo zone',
];

function blueprint(
  mode: PresenterStrategyMode,
  sizePercent: number,
  placement: PresenterPlacement,
  reason: string,
  priority: PresenterStrategyPriority = 'content-first',
): PresenterSlideBlueprint {
  return {
    mode,
    sizePercent,
    placement,
    expression: '',
    pose: '',
    reason,
    priority,
    mustNotCover: [...DEFAULT_MUST_NOT_COVER],
  };
}

/** Sprint F.4 — editorial signature rhythm for 5-slide carousels. */
export function planCarouselPresenterAssignments(input: {
  totalSlides: number;
  directions: SlideArtDirection[];
  script: SlideScriptContext[];
}): Map<number, PresenterSlideBlueprint> {
  const assignments = new Map<number, PresenterSlideBlueprint>();

  const presenterLedSlides = input.directions.filter(
    (direction) => direction.visualApproach === 'PRESENTER_EXPLAINER',
  );

  if (input.totalSlides === 5) {
    if (presenterLedSlides.length > 0) {
      const leadSlide = presenterLedSlides[0]!;
      assignments.set(
        leadSlide.slideIndex,
        blueprint(
          'HERO_PRESENTER',
          22,
          'bottom-right',
          'Presenter-led editorial moment — Maya opens the narrative without dominating',
          'presenter-led',
        ),
      );
      assignments.set(
        5,
        blueprint(
          'EDITORIAL_SIGNATURE',
          10,
          'bottom-right',
          'Closing editorial signature — discreet analyst presence',
        ),
      );
      return assignments;
    }

    const slide1 = input.directions.find((direction) => direction.slideIndex === 1);
    const slide3 = input.directions.find((direction) => direction.slideIndex === 3);
    const slide3WantsCommentator =
      slide3?.visualApproach === 'PRESENTER_EXPLAINER' ||
      input.script.find((entry) => entry.index === 3)?.role === 'revelation';

    const skipOpeningPresenter =
      slide1?.visualApproach === 'VERIFIED_MEDIA' &&
      input.script.find((entry) => entry.index === 1)?.role !== 'opening';

    if (!skipOpeningPresenter) {
      if (slide1?.visualApproach === 'PRESENTER_EXPLAINER') {
        assignments.set(
          1,
          blueprint(
            'HERO_PRESENTER',
            20,
            'bottom-right',
            'Opening presenter-led frame — bounded hero presence',
            'presenter-led',
          ),
        );
      } else if (slide1?.visualApproach === 'VERIFIED_MEDIA') {
        assignments.set(
          1,
          blueprint(
            'COMMENTATOR_WINDOW',
            12,
            'bottom-right',
            'Opening commentator window — news photography remains protagonist',
          ),
        );
      } else {
        assignments.set(
          1,
          blueprint(
            'COMMENTATOR_WINDOW',
            14,
            'bottom-right',
            'Opening commentator window — introduces the story without dominating',
          ),
        );
      }
    }

    if (
      skipOpeningPresenter &&
      slide3 &&
      slide3WantsCommentator &&
      assignments.size < MAX_MAYA_SLIDES_PER_CAROUSEL
    ) {
      assignments.set(
        3,
        blueprint(
          'COMMENTATOR_WINDOW',
          12,
          'bottom-right',
          'Mid-carousel analysis window — small commentator, content leads',
        ),
      );
    }

    assignments.set(
      5,
      blueprint(
        'EDITORIAL_SIGNATURE',
        10,
        'bottom-right',
        'Closing editorial signature — Maya as discreet analyst stamp',
      ),
    );

    if (assignments.size > MAX_MAYA_SLIDES_PER_CAROUSEL) {
      const keep = new Map<number, PresenterSlideBlueprint>();
      if (assignments.has(1)) keep.set(1, assignments.get(1)!);
      keep.set(5, assignments.get(5)!);
      return keep;
    }

    return assignments;
  }

  for (const direction of presenterLedSlides.slice(0, MAX_MAYA_SLIDES_PER_CAROUSEL)) {
    assignments.set(
      direction.slideIndex,
      blueprint(
        'HERO_PRESENTER',
        20,
        'bottom-right',
        'Presenter-led content — explicit request',
        'presenter-led',
      ),
    );
  }

  if (assignments.size === 0 && input.totalSlides >= 2) {
    assignments.set(
      input.totalSlides,
      blueprint(
        'EDITORIAL_SIGNATURE',
        10,
        'bottom-right',
        'Closing editorial signature',
      ),
    );
  }

  return assignments;
}

export function resolveSlidePresenterStrategy(input: {
  slideIndex: number;
  totalSlides: number;
  direction: SlideArtDirection;
  hasSource: boolean;
  assignments: Map<number, PresenterSlideBlueprint>;
  presenterId: string;
}): PresenterStrategy {
  const blueprintForSlide = input.assignments.get(input.slideIndex);
  if (!blueprintForSlide) {
    if (input.hasSource) {
      return noPresenterStrategy(
        'Photography and editorial evidence lead — no presenter signature needed',
      );
    }
    return noPresenterStrategy('Content-first editorial frame — Box Aberto leads');
  }

  let mode = blueprintForSlide.mode;
  let sizePercent = blueprintForSlide.sizePercent;

  if (input.hasSource && mode === 'HERO_PRESENTER') {
    mode = 'PICTURE_IN_PICTURE';
    sizePercent = 12;
  } else if (input.hasSource && mode === 'COMMENTATOR_WINDOW') {
    mode = 'PICTURE_IN_PICTURE';
    sizePercent = Math.min(sizePercent, 14);
  } else if (
    input.direction.visualApproach === 'INFOGRAPHIC' &&
    mode !== 'EDITORIAL_SIGNATURE'
  ) {
    mode = 'BACKGROUND_ANALYST';
    sizePercent = 14;
  }

  return buildPresenterStrategy({
    mode,
    reason: blueprintForSlide.reason,
    presenterId: input.presenterId,
    slideIndex: input.slideIndex,
    sizePercent,
    placement: blueprintForSlide.placement,
    priority: blueprintForSlide.priority,
    mustNotCover: blueprintForSlide.mustNotCover,
    expression: pickPresenterExpression(input.slideIndex, mode),
    pose: pickPresenterPose(input.slideIndex, mode),
  });
}
