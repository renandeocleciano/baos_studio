import { join } from 'node:path';
import type { AgentDefinition } from '@baos/agent-runtime';
import { renderFinalSlide, runQualityGate } from '@baos/creative-engine';
import type { SelectedSlideAssets, SlideComposition } from '@baos/domain';
import {
  carouselRendererInputSchema,
  carouselRendererOutputSchema,
  type CarouselRendererInput,
  type CarouselRendererOutput,
} from './schema';

export const CREATIVE_CAROUSEL_RENDERER_AGENT_ID = 'creative.carousel-renderer.v1';

export interface CarouselRendererConfig {
  presenterReferencesAvailable?: boolean;
}

export function createCarouselRendererAgent(
  _config: CarouselRendererConfig = {},
): AgentDefinition<CarouselRendererInput, CarouselRendererOutput> {
  return {
    id: CREATIVE_CAROUSEL_RENDERER_AGENT_ID,
    name: 'Creative Carousel Renderer',
    version: '1.0.0',
    capability: 'media',
    description: 'Composes final 4:5 carousel slides with text, logo and overlays.',
    implementation: 'heuristic',
    inputSchema: carouselRendererInputSchema,
    outputSchema: carouselRendererOutputSchema,
    metadata: { tags: ['creative', 'carousel-renderer'] },
    execute: async (input) => executeCarouselRenderer(input),
  };
}

async function executeCarouselRenderer(
  input: CarouselRendererInput,
): Promise<CarouselRendererOutput> {
  const slides: CarouselRendererOutput['slides'] = [];

  for (const composition of input.compositions as SlideComposition[]) {
    const partialPresenter = input.partialAssets.find(
      (asset) => asset.slideIndex === composition.slideIndex && asset.kind === 'presenter' && asset.localPath,
    );
    const partialBackground = input.partialAssets.find(
      (asset) => asset.slideIndex === composition.slideIndex && asset.kind === 'background' && asset.localPath,
    );
    const source = input.sourceAssets.find((asset) => asset.slideIndex === composition.slideIndex);

    try {
      const rendered = await renderFinalSlide({
        packageId: input.editorialPackageId,
        slideIndex: composition.slideIndex,
        composition,
        storageRoot: input.storageRoot,
        visualPath: partialPresenter?.localPath
          ? join(input.storageRoot, partialPresenter.localPath)
          : partialBackground?.localPath
            ? join(input.storageRoot, partialBackground.localPath)
            : undefined,
        sourceImagePath: source ? join(input.storageRoot, source.localPath) : undefined,
        slideNumber: composition.slideIndex,
        totalSlides: input.totalSlides,
      });

      const selection = input.selectedAssets.find((entry) => entry.slideIndex === composition.slideIndex);
      const quality = runQualityGate({
        slideIndex: composition.slideIndex,
        composition,
        selection: selection
          ? {
              slideIndex: selection.slideIndex,
              selectedAssets: [],
              primaryAssetId: selection.primaryAssetId,
              assetRole: selection.assetRole as SelectedSlideAssets['assetRole'],
              reason: '',
              confidence: 0,
              usedAssetIds: selection.primaryAssetId ? [selection.primaryAssetId] : [],
            }
          : undefined,
        width: rendered.width,
        height: rendered.height,
        presenterReferencesAvailable: input.presenterReferencesAvailable,
        presenterReferencesSent: 0,
        usedSourceImage: Boolean(source),
        generationMode: composition.generationMode,
      });

      slides.push({
        slideIndex: composition.slideIndex,
        localPath: rendered.relativePath,
        width: rendered.width,
        height: rendered.height,
        status: quality.status === 'GENERATED' ? 'GENERATED' : 'NEEDS_REVIEW',
        issues: quality.issues,
        metadata: { layoutType: composition.layoutType, generationMode: composition.generationMode },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      slides.push({
        slideIndex: composition.slideIndex,
        status: 'FAILED',
        issues: [message],
      });
    }
  }

  const okCount = slides.filter((slide) => slide.status === 'GENERATED' || slide.status === 'NEEDS_REVIEW').length;
  const status = okCount === slides.length ? 'completed' : okCount > 0 ? 'partial' : 'failed';

  return {
    packageId: input.editorialPackageId,
    slides,
    status,
  };
}
