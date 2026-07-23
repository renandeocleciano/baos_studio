import { z } from 'zod';

const composedPromptSchema = z.object({
  slideIndex: z.number().int().positive(),
  generationMode: z.enum([
    'GENERATE_BACKGROUND_ONLY',
    'GENERATE_PRESENTER_ONLY',
    'USE_SOURCE_IMAGE',
    'COMPOSE_WITH_RENDERER',
    'SVG_INFOGRAPHIC',
  ]),
  prompt: z.string(),
  negativePrompt: z.string().optional(),
  referenceImagePaths: z.array(z.string()).default([]),
  metadata: z.record(z.unknown()).optional(),
});

export const partialImageGeneratorInputSchema = z.object({
  editorialPackageId: z.string().uuid(),
  prompts: z.array(composedPromptSchema).min(1),
});

const partialAssetSchema = z.object({
  slideIndex: z.number().int().positive(),
  kind: z.enum(['presenter', 'background']),
  provider: z.string(),
  prompt: z.string(),
  localPath: z.string().optional(),
  mimeType: z.string().optional(),
  status: z.enum(['GENERATED', 'FAILED', 'SKIPPED']),
  error: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const partialImageGeneratorOutputSchema = z.object({
  packageId: z.string().uuid(),
  partialAssets: z.array(partialAssetSchema),
  status: z.enum(['completed', 'partial', 'failed']),
  deprecatedDirectSlidePipeline: z.literal(true),
});

export type PartialImageGeneratorInput = z.infer<typeof partialImageGeneratorInputSchema>;
export type PartialImageGeneratorOutput = z.infer<typeof partialImageGeneratorOutputSchema>;
