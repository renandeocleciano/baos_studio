import { z } from 'zod';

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
  claim: z.string().optional(),
});

const mediaAssetSchema = z.object({
  id: z.string().uuid(),
  fileName: z.string(),
  alt: z.string().nullable().optional(),
  localPath: z.string(),
  sourceUrl: z.string(),
  position: z.number().optional(),
});

export const assetSelectorInputSchema = z.object({
  editorialPackageId: z.string().uuid(),
  slideArtDirections: z.array(slideArtDirectionSchema).min(1),
  script: z.array(slideScriptSchema).default([]),
  mediaAssets: z.array(mediaAssetSchema).default([]),
});

const selectedSlideAssetsSchema = z.object({
  slideIndex: z.number().int().positive(),
  selectedAssets: z.array(
    z.object({
      assetId: z.string(),
      fileName: z.string(),
      localPath: z.string(),
      sourceUrl: z.string(),
      alt: z.string().nullable().optional(),
      score: z.number(),
    }),
  ),
  primaryAssetId: z.string().nullable(),
  assetRole: z.enum([
    'HERO_SOURCE_IMAGE',
    'BACKGROUND_SOURCE_IMAGE',
    'EVIDENCE_IMAGE',
    'PRESENTER_REFERENCE',
    'BRAND_ASSET',
    'NONE',
  ]),
  reason: z.string(),
  confidence: z.number(),
  usedAssetIds: z.array(z.string()),
});

export const assetSelectorOutputSchema = z.object({
  editorialPackageId: z.string().uuid(),
  selectedAssets: z.array(selectedSlideAssetsSchema),
});

export type AssetSelectorInput = z.infer<typeof assetSelectorInputSchema>;
export type AssetSelectorOutput = z.infer<typeof assetSelectorOutputSchema>;
