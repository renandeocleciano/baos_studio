export const PRESENTER_STRATEGY_MODES = [
  'HERO_PRESENTER',
  'EDITORIAL_SIGNATURE',
  'COMMENTATOR_WINDOW',
  'PICTURE_IN_PICTURE',
  'BACKGROUND_ANALYST',
  'NO_PRESENTER',
] as const;

export type PresenterStrategyMode = (typeof PRESENTER_STRATEGY_MODES)[number];

export type PresenterPlacement =
  | 'left'
  | 'right'
  | 'bottom-left'
  | 'bottom-right'
  | 'top-right'
  | 'center';

export type PresenterStrategyPriority = 'content-first' | 'balanced' | 'presenter-led';

export interface PresenterStrategy {
  mode: PresenterStrategyMode;
  reason: string;
  presenterId: string | null;
  expression: string | null;
  pose: string | null;
  placement: PresenterPlacement | null;
  /** @deprecated use sizePercent */
  approximateSizePercent: number;
  sizePercent: number;
  allowedSlide: boolean;
  position: PresenterPlacement | null;
  priority: PresenterStrategyPriority;
  mustNotCover: string[];
}
