import { z } from 'zod';
import { compositionPlannerOutputSchema } from '../composition-planner/schema';
import { assetSelectorOutputSchema } from '../asset-selector/schema';

export const promptComposerInputSchema = z.object({
  editorialPackageId: z.string().uuid(),
  compositions: compositionPlannerOutputSchema.shape.compositions,
  selectedAssets: assetSelectorOutputSchema.shape.selectedAssets,
  presenterDataset: z
    .object({
      profile: z.object({
        id: z.string(),
        displayName: z.string(),
        version: z.string(),
        role: z.string(),
        company: z.string(),
        language: z.string(),
        identityLock: z.boolean(),
        configPath: z.string(),
        storagePath: z.string(),
        identityReferences: z.array(z.string()),
        visualMemory: z.object({
          enabled: z.boolean(),
          generatedPath: z.string(),
          approvedPath: z.string(),
          rejectedPath: z.string(),
          cachePath: z.string().optional(),
          metadataPath: z.string(),
          useApprovedAsFutureReferences: z.boolean(),
        }),
        defaults: z.object({
          expression: z.string(),
          pose: z.string(),
          outfit: z.string(),
          environment: z.string(),
          aspectRatio: z.string(),
        }),
        rules: z.object({
          neverInventPresenter: z.boolean(),
          requireIdentityReferences: z.boolean(),
          neverGenerateText: z.boolean(),
          neverGenerateLogo: z.boolean(),
          preserveIdentity: z.boolean(),
        }),
      }),
      promptTemplate: z.string(),
      configDir: z.string(),
      storageDir: z.string(),
      identityReferencePaths: z.array(z.string()),
      approvedMemoryPaths: z.array(z.string()),
      missingReferences: z.array(z.string()),
      hasIdentityReferences: z.boolean(),
      canUsePresenter: z.boolean(),
    })
    .nullable(),
  storageRoot: z.string(),
});

export const promptComposerOutputSchema = z.object({
  editorialPackageId: z.string().uuid(),
  prompts: z.array(
    z.object({
      slideIndex: z.number(),
      generationMode: z.string(),
      prompt: z.string(),
      negativePrompt: z.string(),
      referenceImagePaths: z.array(z.string()),
      metadata: z.record(z.unknown()),
    }),
  ),
});

export type PromptComposerInput = z.infer<typeof promptComposerInputSchema>;
export type PromptComposerOutput = z.infer<typeof promptComposerOutputSchema>;
