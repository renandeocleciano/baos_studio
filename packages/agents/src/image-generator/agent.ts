import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { AgentDefinition } from '@baos/agent-runtime';
import {
  buildFinalSlideRelativePath,
  savePresenterVisualMemory,
} from '@baos/creative-engine';
import {
  generateValidatedImage,
  ImageValidationError,
  type ImageGenerationProvider,
} from '@baos/image-gateway';
import {
  referenceImageGeneratorInputSchema,
  referenceImageGeneratorOutputSchema,
  type ReferenceImageGeneratorInput,
  type ReferenceImageGeneratorOutput,
} from './schema-v3';

export const CREATIVE_IMAGE_GENERATOR_AGENT_ID = 'creative.image-generator.v1';

export interface ImageGeneratorConfig {
  storageRoot: string;
  imageProvider: ImageGenerationProvider;
  onArtifact?: (artifact: {
    artifactType: 'prompt' | 'response' | 'image' | 'json' | 'log';
    label?: string;
    content?: unknown;
    textContent?: string;
    metadata?: Record<string, unknown>;
  }) => Promise<void>;
}

export function createImageGeneratorAgent(
  config: ImageGeneratorConfig,
): AgentDefinition<ReferenceImageGeneratorInput, ReferenceImageGeneratorOutput> {
  return {
    id: CREATIVE_IMAGE_GENERATOR_AGENT_ID,
    name: 'Creative Image Generator',
    version: '3.0.0',
    capability: 'media',
    description:
      'Generates premium reference-based final carousel slides via GPT Images with visual references.',
    implementation: 'heuristic',
    inputSchema: referenceImageGeneratorInputSchema,
    outputSchema: referenceImageGeneratorOutputSchema,
    metadata: {
      tags: ['creative', 'image', 'media'],
      engine: 'reference-based-v2',
    },
    execute: async (input) => executeReferenceImageGenerator(input, config),
  };
}

async function executeReferenceImageGenerator(
  input: ReferenceImageGeneratorInput,
  config: ImageGeneratorConfig,
): Promise<ReferenceImageGeneratorOutput> {
  const generatedSlides: ReferenceImageGeneratorOutput['generatedSlides'] = [];

    for (const creativePackage of input.creativePackages) {
    if (!creativePackage.prompt.trim()) {
      generatedSlides.push({
        slideIndex: creativePackage.slideIndex,
        provider: config.imageProvider.name,
        prompt: creativePackage.prompt,
        status: 'SKIPPED',
        metadata: {
          reason: creativePackage.metadata.reason ?? 'Prompt blocked or empty',
        },
      });
      continue;
    }

    await config.onArtifact?.({
      artifactType: 'prompt',
      label: `final-slide-${creativePackage.slideIndex}`,
      textContent: creativePackage.prompt,
      metadata: {
        referenceImages: creativePackage.referenceImagePaths.length,
        usePresenter: creativePackage.usePresenter,
      },
    });

    try {
      const generation = await generateValidatedImage(config.imageProvider, {
        prompt: creativePackage.prompt,
        negativePrompt: creativePackage.negativePrompt,
        aspectRatio: '4:5',
        referenceImages: creativePackage.referenceImagePaths.map((path) => ({ path })),
      });

      const relativePath = buildFinalSlideRelativePath(
        input.editorialPackageId,
        creativePackage.slideIndex,
      );
      const absolutePath = join(config.storageRoot, relativePath);
      await mkdir(dirname(absolutePath), { recursive: true });
      await writeFile(absolutePath, generation.imageBuffer);

      let visualMemorySaved = false;
      let visualMemoryImageId: string | undefined;

      if (
        creativePackage.usePresenter &&
        input.presenterStorageDir &&
        input.presenterVisualMemory?.enabled
      ) {
        const saved = await savePresenterVisualMemory({
          storageDir: input.presenterStorageDir,
          visualMemory: input.presenterVisualMemory,
          imageBuffer: generation.imageBuffer,
          slideIndex: creativePackage.slideIndex,
          editorialPackageId: input.editorialPackageId,
          prompt: generation.revisedPrompt ?? creativePackage.prompt,
          provider: generation.provider,
          sourceReferences: creativePackage.selectedSourceImages.map((ref) => ref.path),
          presenterReferences: creativePackage.presenterReferences.map((ref) => ref.path),
          presenterStrategy: {
            ...creativePackage.presenterStrategy,
            sizePercent:
              creativePackage.presenterStrategy.sizePercent ??
              creativePackage.presenterStrategy.approximateSizePercent,
            allowedSlide:
              creativePackage.presenterStrategy.allowedSlide ??
              creativePackage.presenterStrategy.mode !== 'NO_PRESENTER',
            position:
              creativePackage.presenterStrategy.position ??
              creativePackage.presenterStrategy.placement,
            priority: creativePackage.presenterStrategy.priority ?? 'content-first',
            mustNotCover: creativePackage.presenterStrategy.mustNotCover ?? [],
          },
          referenceImages: creativePackage.referenceImagePaths,
        });
        visualMemorySaved = true;
        visualMemoryImageId = saved.imageId;
      }

      const referenceImagesSent = Number(
        generation.safeResponseSummary.referenceImagesSent ?? creativePackage.referenceImagePaths.length,
      );

      generatedSlides.push({
        slideIndex: creativePackage.slideIndex,
        localPath: relativePath,
        mimeType: generation.mimeType,
        provider: generation.provider,
        prompt: generation.revisedPrompt ?? creativePackage.prompt,
        status: 'GENERATED',
        referenceImagesSent,
        visualMemorySaved,
        visualMemoryImageId,
        metadata: {
          providerResponseType: generation.providerResponseType,
          fileSizeBytes: generation.fileSizeBytes,
          width: generation.width,
          height: generation.height,
          validationStatus: generation.validationStatus,
          safeResponseSummary: generation.safeResponseSummary,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      generatedSlides.push({
        slideIndex: creativePackage.slideIndex,
        provider: config.imageProvider.name,
        prompt: creativePackage.prompt,
        status: 'FAILED',
        error: message,
        metadata:
          error instanceof ImageValidationError
            ? {
                validationStatus: error.validation.validationStatus,
                validationError: error.validation.validationError,
              }
            : undefined,
      });
    }
  }

  const generatedCount = generatedSlides.filter((slide) => slide.status === 'GENERATED').length;
  const requiredCount = generatedSlides.filter((slide) => slide.status !== 'SKIPPED').length;
  const status =
    generatedCount === requiredCount
      ? 'completed'
      : generatedCount > 0
        ? 'partial'
        : requiredCount === 0
          ? 'completed'
          : 'failed';

  return {
    packageId: input.editorialPackageId,
    generatedSlides,
    status,
    engine: 'creative-engine-v2',
  };
}
