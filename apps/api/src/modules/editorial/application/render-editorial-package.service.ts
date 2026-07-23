import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AgentRuntime } from '@baos/agent-runtime';
import {
  CREATIVE_IMAGE_GENERATOR_AGENT_ID,
  type ReferenceImageGeneratorOutput,
} from '@baos/agents';
import {
  PresenterDatasetLoader,
  runQualityGate,
  runCarouselPresenterQualityGate,
  readEditorialManifest,
  updateEditorialManifest,
  detectPresenterPresenceInSlide,
  estimatePresenterDominanceInSlide,
} from '@baos/creative-engine';
import { validateImageBuffer } from '@baos/image-gateway';
import { asOrganizationId } from '@baos/shared';
import type {
  CreativePackage,
  SelectedSlideAssets,
  SlideComposition,
} from '@baos/domain';
import type { RootConfig } from '../../../config/configuration';
import { AgentBootstrapService } from '../../agent/application/agent-bootstrap.service';
import { OrganizationService } from '../../tenant/organization.service';
import { EditorialPackageRepository } from '../infrastructure/editorial-package.repository';
import { CreativePlanRepository } from '../infrastructure/creative-plan.repository';
import { FinalSlideAssetRepository } from '../infrastructure/final-slide-asset.repository';
import {
  toFinalSlideAssetResponse,
  type FinalSlideAssetResponse,
} from './final-slide-asset.mapper';

export interface RenderEditorialPackageResponse {
  packageId: string;
  slides: FinalSlideAssetResponse[];
  status: 'completed' | 'partial' | 'failed';
  engine: 'creative-engine-v2';
}

@Injectable()
export class RenderEditorialPackageService {
  private readonly logger = new Logger(RenderEditorialPackageService.name);

  constructor(
    private readonly organizationService: OrganizationService,
    private readonly editorialPackageRepository: EditorialPackageRepository,
    private readonly creativePlanRepository: CreativePlanRepository,
    private readonly finalSlideAssetRepository: FinalSlideAssetRepository,
    private readonly agentBootstrap: AgentBootstrapService,
    private readonly configService: ConfigService<RootConfig, true>,
  ) {}

  private get runtime(): AgentRuntime {
    return this.agentBootstrap.getRuntime();
  }

  private async validatePresenterAssetOnDisk(assetPath: string): Promise<void> {
    try {
      await access(assetPath);
    } catch {
      throw new ServiceUnavailableException(
        `Presenter editorial asset missing on disk: ${assetPath}`,
      );
    }

    const buffer = await readFile(assetPath);
    const validation = validateImageBuffer(buffer);
    if (validation.validationStatus !== 'passed') {
      throw new ServiceUnavailableException(
        `Presenter editorial asset is not a valid image: ${validation.validationError ?? assetPath}`,
      );
    }
  }

  async render(packageId: string): Promise<RenderEditorialPackageResponse> {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const storage = this.configService.get('storage', { infer: true });
    const creative = this.configService.get('creative', { infer: true });
    const configsOrganizationSlug = creative.configsOrganizationSlug;
    const imageProvider = this.agentBootstrap.getImageProvider();
    const skipPresenterVisionCheck = imageProvider.name === 'fixture';

    const organization = await this.organizationService.findBySlug(
      ingestion.defaultOrganizationSlug,
    );

    const editorialPackage = await this.editorialPackageRepository.findById(packageId);
    if (!editorialPackage || editorialPackage.organizationId !== organization.id) {
      const creativePlanById = await this.creativePlanRepository.findById(packageId);
      if (creativePlanById) {
        throw new NotFoundException(
          `Editorial package not found: ${packageId}. You passed the creative plan id — use editorialPackageId for /render: ${creativePlanById.editorialPackageId}`,
        );
      }
      throw new NotFoundException(`Editorial package not found: ${packageId}`);
    }

    const creativePlan = await this.creativePlanRepository.findByPackageId(packageId);
    if (!creativePlan) {
      throw new BadRequestException(
        'Creative plan not found. Run POST /editorial/packages/:id/creative/compose first.',
      );
    }

    const renderableStatuses = new Set(['COMPOSED', 'FAILED', 'RENDERING', 'COMPLETED']);
    if (!renderableStatuses.has(creativePlan.status)) {
      throw new BadRequestException(
        `Creative plan is not ready for render (status: ${creativePlan.status}). Run POST /editorial/packages/:id/creative/compose first.`,
      );
    }

    if (creativePlan.status === 'RENDERING') {
      this.logger.warn(
        { packageId, creativePlanId: creativePlan.id },
        'creative plan estava RENDERING — retomando render',
      );
    }

    const compositions = creativePlan.compositions as unknown as SlideComposition[];
    const selectedAssets = creativePlan.selectedAssets as unknown as SelectedSlideAssets[];
    const creativePackages = (creativePlan.creativePackages ??
      []) as unknown as CreativePackage[];
    const metadata = creativePlan.metadata as Record<string, unknown>;
    const presenterGate = metadata.presenterGate as
      | {
          presenterEnabled?: boolean;
          presenterAssetPath?: string | null;
        }
      | undefined;
    const presenterEnabled = Boolean(
      presenterGate?.presenterEnabled ?? creative.defaultPresenterId,
    );

    if (creativePackages.length === 0) {
      throw new BadRequestException(
        'Creative packages missing. Re-run POST /editorial/packages/:id/creative/compose.',
      );
    }

    const manifest = await readEditorialManifest(storage.root, editorialPackage.id);
    if (presenterEnabled) {
      if (!manifest?.presenterAssetPath) {
        throw new ServiceUnavailableException(
          'Presenter is enabled but manifest.json is missing presenterAssetPath. Re-run compose.',
        );
      }
      await this.validatePresenterAssetOnDisk(manifest.presenterAssetPath);
      this.logger.log(
        { packageId, path: manifest.presenterAssetPath },
        'presenter asset validado — iniciando composição editorial',
      );
    }

    await this.creativePlanRepository.upsert({
      organizationId: organization.id,
      editorialPackageId: editorialPackage.id,
      selectedAssets,
      compositions,
      prompts: creativePlan.prompts as never,
      creativePackages: creativePackages as never,
      status: 'RENDERING',
      metadata,
    });

    const context = { organizationId: asOrganizationId(organization.id), trigger: 'api' as const };

    const presenterLoader = new PresenterDatasetLoader({
      workspaceRoot: creative.workspaceRoot,
      organizationsRoot: creative.organizationsRoot,
    });
    const presenterDataset = await presenterLoader.load(
      configsOrganizationSlug,
      creative.defaultPresenterId,
    );

    const imageResult = await this.runtime.execute<unknown, ReferenceImageGeneratorOutput>(
      CREATIVE_IMAGE_GENERATOR_AGENT_ID,
      {
        editorialPackageId: editorialPackage.id,
        creativePackages,
        presenterStorageDir: presenterDataset?.storageDir,
        presenterVisualMemory: presenterDataset?.profile.visualMemory.enabled
          ? presenterDataset.profile.visualMemory
          : undefined,
      },
      context,
    );

    const assetUsage = new Map<string, number>();
    for (const entry of selectedAssets) {
      for (const assetId of entry.usedAssetIds ?? []) {
        assetUsage.set(assetId, (assetUsage.get(assetId) ?? 0) + 1);
      }
    }

    const allReferencePaths = new Set<string>();
    const slideDominanceScores = new Map<number, number>();
    const slideCenterDominanceScores = new Map<number, number>();
    const renderedSlides: Array<{
      slideIndex: number;
      localPath?: string;
      width?: number;
      height?: number;
      status: 'GENERATED' | 'NEEDS_REVIEW' | 'FAILED';
      issues: string[];
      metadata: Record<string, unknown>;
    }> = [];

    for (const generated of imageResult.output.generatedSlides) {
      const composition = compositions.find((entry) => entry.slideIndex === generated.slideIndex);
      const creativePackage = creativePackages.find((entry) => entry.slideIndex === generated.slideIndex);
      const selection = selectedAssets.find((entry) => entry.slideIndex === generated.slideIndex);

      if (!composition || !creativePackage) continue;

      for (const path of creativePackage.referenceImagePaths) {
        allReferencePaths.add(path);
      }

      if (generated.status === 'FAILED') {
        renderedSlides.push({
          slideIndex: generated.slideIndex,
          status: 'FAILED',
          issues: [generated.error ?? 'Image generation failed'],
          metadata: { generationMode: composition.generationMode },
        });
        continue;
      }

      if (generated.status === 'SKIPPED') {
        renderedSlides.push({
          slideIndex: generated.slideIndex,
          status: 'FAILED',
          issues: [String(generated.metadata?.reason ?? 'Editorial frame generation skipped')],
          metadata: { generationMode: composition.generationMode },
        });
        continue;
      }

      if (generated.status !== 'GENERATED' || !generated.localPath) {
        renderedSlides.push({
          slideIndex: generated.slideIndex,
          status: 'FAILED',
          issues: ['No final image produced for slide'],
          metadata: { generationMode: composition.generationMode },
        });
        continue;
      }

      const primaryReuse = selection?.primaryAssetId
        ? assetUsage.get(selection.primaryAssetId) ?? 0
        : 0;

      let imageBuffer: Buffer | undefined;
      if (generated.localPath) {
        try {
          imageBuffer = await readFile(join(storage.root, generated.localPath));
        } catch {
          imageBuffer = undefined;
        }
      }

      const presenterRequested =
        creativePackage.usePresenter &&
        creativePackage.presenterStrategy.mode !== 'NO_PRESENTER';

      let presenterOmissionDetected = false;
      let presenterDominanceScore = 0;
      let presenterCenterDominanceScore = 0;
      if (presenterRequested && imageBuffer && !skipPresenterVisionCheck) {
        const presence = await detectPresenterPresenceInSlide(
          imageBuffer,
          creativePackage.presenterStrategy.placement,
        );
        presenterOmissionDetected = !presence.detected;
        if (presenterOmissionDetected) {
          this.logger.error(
            {
              packageId,
              slideIndex: generated.slideIndex,
              placement: creativePackage.presenterStrategy.placement,
              skinPixelHits: presence.skinPixelHits,
            },
            'erro de validação: composição sem Maya',
          );
        }

        const dominance = await estimatePresenterDominanceInSlide(imageBuffer);
        presenterDominanceScore = dominance.dominanceScore;
        presenterCenterDominanceScore = dominance.centerDominanceScore;
        slideDominanceScores.set(generated.slideIndex, presenterDominanceScore);
        slideCenterDominanceScores.set(generated.slideIndex, presenterCenterDominanceScore);
      }

      const quality = runQualityGate({
        slideIndex: generated.slideIndex,
        composition,
        selection,
        width: Number(generated.metadata?.width ?? 1080),
        height: Number(generated.metadata?.height ?? 1350),
        presenterReferencesAvailable: Boolean(metadata.presenterCanUse ?? metadata.presenterHasReferences),
        presenterReferencesSent: creativePackage.presenterReferences.length,
        usedSourceImage: creativePackage.selectedSourceImages.length > 0,
        generationMode: composition.generationMode,
        requiredText: creativePackage.requiredText,
        visualMemorySaved: creativePackage.usePresenter ? Boolean(generated.visualMemorySaved) : true,
        referenceImagesSent: generated.referenceImagesSent,
        baseImageReuseCount: primaryReuse,
        slideIsEmpty: false,
        imageBuffer,
        primaryBrandColor: creativePackage.brandSystem?.brand.primaryColor ?? '#E10600',
        requestedPresenterMode: creativePackage.presenterStrategy.mode,
        presenterOmissionDetected,
        presenterDominanceScore,
        presenterCenterDominanceScore,
      });

      renderedSlides.push({
        slideIndex: generated.slideIndex,
        localPath: generated.localPath,
        width: Number(generated.metadata?.width ?? 1080),
        height: Number(generated.metadata?.height ?? 1350),
        status: quality.status === 'GENERATED' ? 'GENERATED' : quality.status === 'FAILED' ? 'FAILED' : 'NEEDS_REVIEW',
        issues: quality.issues,
        metadata: {
          layoutType: composition.layoutType,
          generationMode: composition.generationMode,
          referenceImagesSent: generated.referenceImagesSent,
          visualMemorySaved: generated.visualMemorySaved,
          visualMemoryImageId: generated.visualMemoryImageId,
          presenterStrategy: creativePackage.presenterStrategy.mode,
          presenterOmissionDetected,
          qualityAssessment: quality.assessment,
        },
      });
    }

    const carouselPresenterQuality = runCarouselPresenterQualityGate({
      compositions,
      slideDominanceScores,
      slideCenterDominanceScores,
    });

    if (carouselPresenterQuality.needsReviewReasons.length > 0) {
      for (const slide of renderedSlides) {
        const composition = compositions.find((entry) => entry.slideIndex === slide.slideIndex);
        const presenterOnSlide =
          composition?.usePresenter &&
          composition.presenterStrategy?.mode !== 'NO_PRESENTER';
        if (!presenterOnSlide && carouselPresenterQuality.presenterAppearsTooOften) {
          continue;
        }
        if (slide.status === 'GENERATED') {
          slide.status = 'NEEDS_REVIEW';
        }
        slide.issues = [
          ...new Set([...slide.issues, ...carouselPresenterQuality.needsReviewReasons]),
        ];
        slide.metadata = {
          ...slide.metadata,
          carouselPresenterAssessment: carouselPresenterQuality,
        };
      }
    }

    const presenterSlideIndexes = new Set(
      compositions
        .filter(
          (entry) =>
            entry.usePresenter && entry.presenterStrategy?.mode !== 'NO_PRESENTER',
        )
        .map((entry) => entry.slideIndex),
    );
    const failedPresenterSlides = renderedSlides.filter(
      (slide) =>
        presenterSlideIndexes.has(slide.slideIndex) &&
        slide.status === 'FAILED' &&
        slide.issues.some(
          (issue) =>
            issue.toLowerCase().includes('maya') ||
            issue.toLowerCase().includes('presenter') ||
            issue.toLowerCase().includes('visual memory'),
        ),
    );

    if (presenterEnabled && failedPresenterSlides.length > 0) {
      throw new ServiceUnavailableException({
        message:
          'Editorial render aborted: presenter-enabled slides failed validation. Carousel will not be delivered without Maya.',
        failedSlides: failedPresenterSlides.map((slide) => ({
          slideIndex: slide.slideIndex,
          issues: slide.issues,
        })),
      });
    }

    const persistedSlides = await Promise.all(
      renderedSlides
        .sort((left, right) => left.slideIndex - right.slideIndex)
        .map((slide) =>
          this.finalSlideAssetRepository.upsert({
            organizationId: organization.id,
            editorialPackageId: editorialPackage.id,
            slideIndex: slide.slideIndex,
            localPath: slide.localPath ?? null,
            publicUrl: null,
            width: slide.width ?? null,
            height: slide.height ?? null,
            status: slide.status,
            metadata: {
              issues: slide.issues,
              ...slide.metadata,
            },
          }),
        ),
    );

    const okCount = renderedSlides.filter(
      (slide) => slide.status === 'GENERATED' || slide.status === 'NEEDS_REVIEW',
    ).length;
    const finalStatus =
      okCount === compositions.length
        ? 'completed'
        : okCount > 0
          ? 'partial'
          : 'failed';

    await updateEditorialManifest(storage.root, editorialPackage.id, {
      slidesGenerated: okCount,
      referenceImagesUtilizadas: [...allReferencePaths],
    });

    await this.creativePlanRepository.upsert({
      organizationId: organization.id,
      editorialPackageId: editorialPackage.id,
      selectedAssets,
      compositions,
      prompts: creativePlan.prompts as never,
      creativePackages: creativePackages as never,
      status: finalStatus === 'failed' ? 'FAILED' : 'COMPLETED',
      metadata: {
        ...metadata,
        render: {
          imageStatus: imageResult.output.status,
          finalStatus,
          renderedAt: new Date().toISOString(),
          engine: 'creative-engine-v2',
        },
      },
    });

    await this.editorialPackageRepository.updateMetadata(editorialPackage.id, {
      ...(editorialPackage.metadata as Record<string, unknown>),
      creativeEngine: {
        version: metadata.blueprintPipeline ? '3.0.0' : '2.4.0',
        finalStatus,
        renderedAt: new Date().toISOString(),
        referenceBasedGeneration: true,
        editorialFramePipeline: !metadata.blueprintPipeline,
        blueprintPipeline: Boolean(metadata.blueprintPipeline),
        presenterGateEnforced: presenterEnabled,
        brandSystemVersion: '1.0.0',
        channelPlan: metadata.blueprintPipeline
          ? {
              planned: metadata.deliveryChannels ?? ['instagram'],
              rendered: ['instagram'],
              notRendered: ((metadata.deliveryChannels as string[] | undefined) ?? []).filter(
                (channel) => channel !== 'instagram',
              ),
            }
          : undefined,
      },
    });

    return {
      packageId: editorialPackage.id,
      slides: persistedSlides.map(toFinalSlideAssetResponse),
      status: finalStatus,
      engine: 'creative-engine-v2',
    };
  }
}
