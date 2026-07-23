import { z } from 'zod';
import { compositionPlannerOutputSchema } from '../composition-planner/schema';

export const carouselRendererInputSchema = z.object({
  editorialPackageId: z.string().uuid(),
  storageRoot: z.string(),
  compositions: compositionPlannerOutputSchema.shape.compositions,
  partialAssets: z.array(
    z.object({
      slideIndex: z.number(),
      kind: z.enum(['presenter', 'background']),
      localPath: z.string().optional(),
      status: z.string(),
    }),
  ),
  sourceAssets: z.array(
    z.object({
      slideIndex: z.number(),
      localPath: z.string(),
    }),
  ),
  totalSlides: z.number().int().positive(),
  presenterReferencesAvailable: z.boolean().default(false),
  selectedAssets: z.array(z.object({
    slideIndex: z.number(),
    primaryAssetId: z.string().nullable(),
    assetRole: z.string(),
  })).default([]),
});

export const carouselRendererOutputSchema = z.object({
  packageId: z.string().uuid(),
  slides: z.array(
    z.object({
      slideIndex: z.number(),
      localPath: z.string().optional(),
      width: z.number().optional(),
      height: z.number().optional(),
      status: z.enum(['GENERATED', 'NEEDS_REVIEW', 'FAILED']),
      issues: z.array(z.string()).optional(),
      metadata: z.record(z.unknown()).optional(),
    }),
  ),
  status: z.enum(['completed', 'partial', 'failed']),
});

export type CarouselRendererInput = z.infer<typeof carouselRendererInputSchema>;
export type CarouselRendererOutput = z.infer<typeof carouselRendererOutputSchema>;
