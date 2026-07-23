import { z } from 'zod';

const creativeReferenceImageSchema = z.object({
  path: z.string(),
  role: z.enum(['presenter_identity', 'news_source', 'style', 'approved_memory']),
  label: z.string().optional(),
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

const creativePackageSchema = z.object({
  editorialPackageId: z.string().uuid(),
  slideIndex: z.number().int().positive(),
  slideText: z.string(),
  slideRole: z.string(),
  narrativeContext: z.string(),
  visualGoal: z.string(),
  requiredText: z.string(),
  selectedSourceImages: z.array(creativeReferenceImageSchema),
  presenterReferences: z.array(creativeReferenceImageSchema),
  styleReferences: z.array(creativeReferenceImageSchema),
  brandGuidelines: z.object({
    palette: z.array(z.string()),
    typography: z.string(),
    logoPolicy: z.string(),
    contrast: z.string(),
  }),
  brandSystem: brandSystemSchema.optional(),
  layoutIntent: z.string(),
  prompt: z.string(),
  negativePrompt: z.string(),
  referenceImagePaths: z.array(z.string()),
  outputFormat: z.literal('png'),
  generationMode: z.string(),
  usePresenter: z.boolean(),
  presenterId: z.string().nullable(),
  presenterStrategy: presenterStrategySchema,
  availableAssets: z.array(creativeReferenceImageSchema),
  editorialFrameBrief: z.string(),
  metadata: z.record(z.unknown()),
});

export const referenceImageGeneratorInputSchema = z.object({
  editorialPackageId: z.string().uuid(),
  creativePackages: z.array(creativePackageSchema).min(1),
  presenterStorageDir: z.string().optional(),
  presenterVisualMemory: z
    .object({
      enabled: z.boolean(),
      generatedPath: z.string(),
      approvedPath: z.string(),
      rejectedPath: z.string(),
      metadataPath: z.string(),
      cachePath: z.string().optional(),
      useApprovedAsFutureReferences: z.boolean(),
    })
    .optional(),
});

const generatedSlideSchema = z.object({
  slideIndex: z.number().int().positive(),
  localPath: z.string().optional(),
  mimeType: z.string().optional(),
  provider: z.string(),
  prompt: z.string(),
  status: z.enum(['GENERATED', 'FAILED', 'SKIPPED']),
  error: z.string().optional(),
  referenceImagesSent: z.number().optional(),
  visualMemorySaved: z.boolean().optional(),
  visualMemoryImageId: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const referenceImageGeneratorOutputSchema = z.object({
  packageId: z.string().uuid(),
  generatedSlides: z.array(generatedSlideSchema),
  status: z.enum(['completed', 'partial', 'failed']),
  engine: z.literal('creative-engine-v2'),
});

export type ReferenceImageGeneratorInput = z.infer<typeof referenceImageGeneratorInputSchema>;
export type ReferenceImageGeneratorOutput = z.infer<typeof referenceImageGeneratorOutputSchema>;
