import { z } from 'zod';
import {
  EDITORIAL_PACKAGE_ASSET_STATUSES,
  EDITORIAL_PACKAGE_ASSET_TYPES,
} from '@baos/domain';

const slideArtDirectionInputSchema = z.object({
  slideIndex: z.number().int().positive(),
  visualApproach: z.enum([
    'VERIFIED_MEDIA',
    'PRESENTER_EXPLAINER',
    'INFOGRAPHIC',
    'ABSTRACT_CONCEPT',
    'EDITORIAL_TEXT',
  ]),
  shotType: z.string().min(1),
  subject: z.string().min(1),
  expression: z.string().optional(),
  background: z.string().min(1),
  referenceImageRequired: z.boolean(),
  referenceImageHint: z.string().optional(),
  imagePrompt: z.string().min(1),
});

const slideScriptInputSchema = z.object({
  index: z.number().int().positive(),
  body: z.string().min(1),
  title: z.string().optional(),
});

const sourceInputSchema = z.object({
  label: z.string(),
  url: z.string().optional(),
  excerpt: z.string().optional(),
});

const mediaAssetInputSchema = z.object({
  id: z.string().uuid(),
  fileName: z.string(),
  alt: z.string().nullable().optional(),
  localPath: z.string(),
  sourceUrl: z.string(),
});

const presenterConfigSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export const imageGeneratorInputSchema = z.object({
  editorialPackageId: z.string().uuid(),
  slideArtDirections: z.array(slideArtDirectionInputSchema).min(1),
  script: z.array(slideScriptInputSchema).default([]),
  sources: z.array(sourceInputSchema).default([]),
  mediaAssets: z.array(mediaAssetInputSchema).default([]),
  presenter: presenterConfigSchema.optional(),
});

const generatedAssetSchema = z.object({
  slideIndex: z.number().int().positive(),
  assetType: z.enum(EDITORIAL_PACKAGE_ASSET_TYPES),
  provider: z.string().min(1),
  prompt: z.string().min(1),
  localPath: z.string().optional(),
  publicUrl: z.string().optional(),
  mimeType: z.string().optional(),
  status: z.enum(EDITORIAL_PACKAGE_ASSET_STATUSES),
  error: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const imageGeneratorOutputSchema = z.object({
  packageId: z.string().uuid(),
  assets: z.array(generatedAssetSchema),
  status: z.enum(['completed', 'partial', 'failed']),
});

export type ImageGeneratorInput = z.infer<typeof imageGeneratorInputSchema>;
export type ImageGeneratorOutput = z.infer<typeof imageGeneratorOutputSchema>;
export type GeneratedSlideAsset = z.infer<typeof generatedAssetSchema>;

export function assertPackageReadyForImageGeneration(input: ImageGeneratorInput): void {
  if (input.slideArtDirections.length === 0) {
    throw new Error('Editorial package has no slide art directions');
  }

  const indexes = input.slideArtDirections.map((direction) => direction.slideIndex);
  const unique = new Set(indexes);
  if (unique.size !== indexes.length) {
    throw new Error('Duplicate slideIndex values in slideArtDirections');
  }
}
