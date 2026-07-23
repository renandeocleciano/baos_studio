export const SLIDE_ASSET_ROLES = [
  'HERO_SOURCE_IMAGE',
  'BACKGROUND_SOURCE_IMAGE',
  'EVIDENCE_IMAGE',
  'PRESENTER_REFERENCE',
  'BRAND_ASSET',
  'NONE',
] as const;

export type SlideAssetRole = (typeof SLIDE_ASSET_ROLES)[number];

export const LAYOUT_TYPES = [
  'PRESENTER_LEFT_TEXT_RIGHT',
  'PRESENTER_RIGHT_TEXT_LEFT',
  'SOURCE_IMAGE_WITH_OVERLAY',
  'INFOGRAPHIC_CANVAS',
  'TEXT_ONLY_EDITORIAL',
  'SPLIT_SOURCE_AND_PRESENTER',
  'SOURCE_IMAGE_HERO_WITH_RED_EDITORIAL_BANNER',
  'SOURCE_IMAGE_WITH_CORNER_PRESENTER',
  'SPLIT_SOURCE_IMAGE_AND_PRESENTER',
  'DARK_EDITORIAL_TEXT_WITH_RED_ACCENT',
  'INFOGRAPHIC_WITH_RED_CALLOUTS',
  'FINAL_CTA_WITH_PRESENTER',
  'EDITORIAL_FRAME',
] as const;

export type LayoutType = (typeof LAYOUT_TYPES)[number];

export const GENERATION_MODES = [
  'GENERATE_BACKGROUND_ONLY',
  'GENERATE_PRESENTER_ONLY',
  'GENERATE_FINAL_SLIDE',
  'USE_SOURCE_IMAGE',
  'COMPOSE_WITH_RENDERER',
  'SVG_INFOGRAPHIC',
] as const;

export type GenerationMode = (typeof GENERATION_MODES)[number];

export const CREATIVE_PLAN_STATUSES = [
  'DRAFT',
  'COMPOSED',
  'RENDERING',
  'COMPLETED',
  'FAILED',
] as const;

export type CreativePlanStatus = (typeof CREATIVE_PLAN_STATUSES)[number];

export interface SelectedSlideAssetEntry {
  assetId: string;
  fileName: string;
  localPath: string;
  sourceUrl: string;
  alt?: string | null;
  score: number;
}

export interface SelectedSlideAssets {
  slideIndex: number;
  selectedAssets: SelectedSlideAssetEntry[];
  primaryAssetId: string | null;
  assetRole: SlideAssetRole;
  reason: string;
  confidence: number;
  usedAssetIds: string[];
}

export interface TextBlock {
  id: string;
  text: string;
  role: 'headline' | 'body' | 'caption' | 'cta';
  maxLines?: number;
}

import type { PresenterStrategy } from './presenter-strategy.types';
import type { BrandSystem } from './brand-system.types';
import type { LayoutBlueprint } from './layout-blueprint.types';

export interface SlideComposition {
  slideIndex: number;
  layoutType: LayoutType;
  usePresenter: boolean;
  presenterId: string | null;
  presenterExpression: string | null;
  presenterPose: string | null;
  presenterPosition: 'left' | 'right' | 'center' | null;
  useSourceImage: boolean;
  sourceImageId: string | null;
  backgroundType: 'source' | 'generated' | 'solid' | 'gradient';
  textBlocks: TextBlock[];
  safeAreas: { top: number; right: number; bottom: number; left: number };
  visualElements: string[];
  generationMode: GenerationMode;
  brandColorUsage?: string;
  redDesignElement?: string;
  textZone?: string;
  presenterStrategy?: PresenterStrategy;
  layoutBlueprint?: LayoutBlueprint;
}

export interface ComposedSlidePrompt {
  slideIndex: number;
  generationMode: GenerationMode;
  prompt: string;
  negativePrompt: string;
  referenceImagePaths: string[];
  metadata: Record<string, unknown>;
}

import type { CreativePackage } from './creative-package.types';

export interface CreativePlanRecord {
  id: string;
  organizationId: string;
  editorialPackageId: string;
  selectedAssets: SelectedSlideAssets[];
  compositions: SlideComposition[];
  prompts: ComposedSlidePrompt[];
  creativePackages: CreativePackage[];
  status: CreativePlanStatus;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}
