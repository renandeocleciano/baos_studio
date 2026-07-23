import { z } from 'zod';
import { assetSelectorOutputSchema } from '../asset-selector/schema';

const slideArtDirectionSchema = z.object({
  slideIndex: z.number().int().positive(),
  visualApproach: z.enum([
    'VERIFIED_MEDIA',
    'PRESENTER_EXPLAINER',
    'INFOGRAPHIC',
    'ABSTRACT_CONCEPT',
    'EDITORIAL_TEXT',
  ]),
  shotType: z.string(),
  subject: z.string(),
  expression: z.string().optional(),
  background: z.string(),
  referenceImageRequired: z.boolean(),
  referenceImageHint: z.string().optional(),
  imagePrompt: z.string(),
});

const slideScriptSchema = z.object({
  index: z.number().int().positive(),
  body: z.string(),
  title: z.string().optional(),
});

const presenterDatasetSchema = z
  .object({
    profile: z.object({
      id: z.string(),
      displayName: z.string(),
      defaults: z.object({
        expression: z.string(),
        pose: z.string(),
        outfit: z.string(),
        environment: z.string(),
        aspectRatio: z.string(),
      }),
    }),
    hasIdentityReferences: z.boolean(),
    canUsePresenter: z.boolean(),
    missingReferences: z.array(z.string()).optional(),
  })
  .nullable();

const brandSystemSchema = z.object({
  brand: z.object({
    name: z.string(),
    primaryColor: z.string(),
    primaryDark: z.string(),
    primaryLight: z.string(),
    backgroundDark: z.string(),
    backgroundPanel: z.string(),
    textPrimary: z.string(),
    textSecondary: z.string(),
    accent: z.string(),
  }),
  visualLanguage: z.object({
    mood: z.string(),
    contrast: z.string(),
    texture: z.string(),
    redUsage: z.string(),
    avoidPrimaryColors: z.array(z.string()),
    typography: z.string(),
    composition: z.string(),
  }),
  rules: z.array(z.string()),
});

const presenterStrategySchema = z.object({
  mode: z.enum([
    'HERO_PRESENTER',
    'EDITORIAL_SIGNATURE',
    'COMMENTATOR_WINDOW',
    'PICTURE_IN_PICTURE',
    'BACKGROUND_ANALYST',
    'NO_PRESENTER',
  ]),
  reason: z.string(),
  presenterId: z.string().nullable(),
  expression: z.string().nullable(),
  pose: z.string().nullable(),
  placement: z
    .enum(['left', 'right', 'bottom-left', 'bottom-right', 'top-right', 'center'])
    .nullable(),
  approximateSizePercent: z.number(),
  sizePercent: z.number().optional(),
  allowedSlide: z.boolean().optional(),
  position: z
    .enum(['left', 'right', 'bottom-left', 'bottom-right', 'top-right', 'center'])
    .nullable()
    .optional(),
  priority: z.enum(['content-first', 'balanced', 'presenter-led']).optional(),
  mustNotCover: z.array(z.string()).optional(),
});

export const compositionPlannerInputSchema = z.object({
  editorialPackageId: z.string().uuid(),
  slideArtDirections: z.array(slideArtDirectionSchema).min(1),
  script: z.array(slideScriptSchema).default([]),
  selectedAssets: assetSelectorOutputSchema.shape.selectedAssets,
  presenterDataset: presenterDatasetSchema,
  brandSystem: brandSystemSchema.optional(),
  layoutBlueprints: z.array(z.any()).optional(),
});

export const compositionPlannerOutputSchema = z.object({
  editorialPackageId: z.string().uuid(),
  compositions: z.array(
    z.object({
      slideIndex: z.number(),
      layoutType: z.string(),
      usePresenter: z.boolean(),
      presenterId: z.string().nullable(),
      presenterExpression: z.string().nullable(),
      presenterPose: z.string().nullable(),
      presenterPosition: z.enum(['left', 'right', 'center']).nullable(),
      useSourceImage: z.boolean(),
      sourceImageId: z.string().nullable(),
      backgroundType: z.string(),
      textBlocks: z.array(z.object({ id: z.string(), text: z.string(), role: z.string() })),
      safeAreas: z.object({ top: z.number(), right: z.number(), bottom: z.number(), left: z.number() }),
      visualElements: z.array(z.string()),
      generationMode: z.string(),
      brandColorUsage: z.string().optional(),
      redDesignElement: z.string().optional(),
      textZone: z.string().optional(),
      presenterStrategy: presenterStrategySchema.optional(),
    }),
  ),
});

export type CompositionPlannerInput = z.infer<typeof compositionPlannerInputSchema>;
export type CompositionPlannerOutput = z.infer<typeof compositionPlannerOutputSchema>;
