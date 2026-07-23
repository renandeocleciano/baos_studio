import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AgentRuntime } from '@baos/agent-runtime';
import {
  CREATIVE_ASSET_SELECTOR_AGENT_ID,
  CREATIVE_COMPOSITION_PLANNER_AGENT_ID,
  type AssetSelectorOutput,
  type CompositionPlannerOutput,
} from '@baos/agents';
import {
  PresenterDatasetLoader,
  buildCreativePackages,
  BrandSystemLoader,
  ensurePresenterEditorialAsset,
  PresenterAssetGateError,
  buildInitialManifest,
  writeEditorialManifest,
} from '@baos/creative-engine';
import { join } from 'node:path';
import type { ComposedSlidePrompt, CreativePackage, EditorialDirectorV3Plan, LayoutBlueprint, SlideArtDirection, SlideComposition, SlideScript } from '@baos/domain';
import { asOrganizationId } from '@baos/shared';
import type { RootConfig } from '../../../config/configuration';
import { AgentBootstrapService } from '../../agent/application/agent-bootstrap.service';
import { MediaAssetRepository } from '../../ingestion/infrastructure/media-asset.repository';
import { OrganizationService } from '../../tenant/organization.service';
import { EditorialPackageRepository } from '../infrastructure/editorial-package.repository';
import { CreativePlanRepository } from '../infrastructure/creative-plan.repository';
import { toCreativePlanResponse, type CreativePlanResponse } from './creative-plan.mapper';

@Injectable()
export class ComposeEditorialPackageService {
  private readonly logger = new Logger(ComposeEditorialPackageService.name);

  constructor(
    private readonly organizationService: OrganizationService,
    private readonly editorialPackageRepository: EditorialPackageRepository,
    private readonly creativePlanRepository: CreativePlanRepository,
    private readonly mediaAssetRepository: MediaAssetRepository,
    private readonly agentBootstrap: AgentBootstrapService,
    private readonly configService: ConfigService<RootConfig, true>,
  ) {}

  private get runtime(): AgentRuntime {
    return this.agentBootstrap.getRuntime();
  }

  async compose(packageId: string): Promise<CreativePlanResponse> {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const storage = this.configService.get('storage', { infer: true });
    const creative = this.configService.get('creative', { infer: true });

    const organization = await this.organizationService.findBySlug(
      ingestion.defaultOrganizationSlug,
    );

    const editorialPackage = await this.editorialPackageRepository.findById(packageId);
    if (!editorialPackage || editorialPackage.organizationId !== organization.id) {
      throw new NotFoundException(`Editorial package not found: ${packageId}`);
    }

    if (editorialPackage.status !== 'completed') {
      throw new BadRequestException('Editorial package is not ready for creative composition');
    }

    const slideArtDirections = editorialPackage.slideArtDirections as unknown as SlideArtDirection[];
    const script = editorialPackage.script as unknown as SlideScript[];
    const mediaAssets = await this.mediaAssetRepository.listByContentItem(
      editorialPackage.contentItemId,
    );

    const packageMetadata = editorialPackage.metadata as Record<string, unknown>;
    const editorialDirectorV3 = packageMetadata.editorialDirectorV3 as EditorialDirectorV3Plan | undefined;
    const layoutBlueprints = editorialDirectorV3?.layoutBlueprints as LayoutBlueprint[] | undefined;
    const usesBlueprintPipeline = Boolean(layoutBlueprints?.length);

    const context = { organizationId: asOrganizationId(organization.id), trigger: 'api' as const };

    const configsOrganizationSlug = creative.configsOrganizationSlug;

    const presenterLoader = new PresenterDatasetLoader({
      workspaceRoot: creative.workspaceRoot,
      organizationsRoot: creative.organizationsRoot,
    });
    const presenterDataset = await presenterLoader.load(
      configsOrganizationSlug,
      creative.defaultPresenterId,
    );

    const presenterEnabled = Boolean(creative.defaultPresenterId);
    let presenterAssetPath: string | null = null;
    let presenterGenerated = false;
    let presenterReused = false;
    let presenterGenerationTime: string | null = null;

    if (presenterEnabled) {
      if (!presenterDataset) {
        throw new ServiceUnavailableException({
          message: `Presenter "${creative.defaultPresenterId}" is configured but dataset could not be loaded`,
          configsOrganizationSlug,
          workspaceRoot: creative.workspaceRoot,
          organizationsRoot: creative.organizationsRoot,
          expectedPath: join(
            creative.organizationsRoot,
            configsOrganizationSlug,
            'presenters',
            creative.defaultPresenterId,
          ),
        });
      }
      if (!presenterDataset.canUsePresenter) {
        throw new ServiceUnavailableException(
          `Presenter "${creative.defaultPresenterId}" cannot be used: missing identity references (${presenterDataset.missingReferences.join(', ')})`,
        );
      }

      try {
        const gate = await ensurePresenterEditorialAsset({
          dataset: presenterDataset,
          imageProvider: this.agentBootstrap.getImageProvider(),
          log: (message, meta) => this.logger.log({ ...meta, packageId }, message),
        });
        presenterAssetPath = gate.presenterAssetPath;
        presenterGenerated = gate.presenterGenerated;
        presenterReused = gate.presenterReused;
        presenterGenerationTime = gate.presenterGenerationTime;
      } catch (error) {
        if (error instanceof PresenterAssetGateError) {
          throw new ServiceUnavailableException({
            message: error.message,
            code: error.code,
            presenterId: creative.defaultPresenterId,
          });
        }
        throw error;
      }
    }

    this.logger.log({ packageId }, 'iniciando composição editorial');

    const manifest = buildInitialManifest({
      editorialPackageId: editorialPackage.id,
      presenterEnabled,
      presenterAssetPath,
      presenterGenerated,
      presenterReused,
      presenterGenerationTime,
    });
    await writeEditorialManifest(storage.root, manifest);

    const selectorResult = await this.runtime.execute<unknown, AssetSelectorOutput>(
      CREATIVE_ASSET_SELECTOR_AGENT_ID,
      {
        editorialPackageId: editorialPackage.id,
        slideArtDirections,
        script,
        mediaAssets: mediaAssets.map((asset) => ({
          id: asset.id,
          fileName: asset.fileName,
          alt: asset.alt,
          localPath: asset.localPath,
          sourceUrl: asset.sourceUrl,
          position: asset.position,
        })),
      },
      context,
    );

    const brandLoader = new BrandSystemLoader({
      workspaceRoot: creative.workspaceRoot,
      organizationsRoot: creative.organizationsRoot,
    });
    const brandSystem = await brandLoader.load(configsOrganizationSlug);

    const plannerResult = await this.runtime.execute<unknown, CompositionPlannerOutput>(
      CREATIVE_COMPOSITION_PLANNER_AGENT_ID,
      {
        editorialPackageId: editorialPackage.id,
        slideArtDirections,
        script,
        selectedAssets: selectorResult.output.selectedAssets,
        presenterDataset: presenterDataset
          ? {
              profile: {
                id: presenterDataset.profile.id,
                displayName: presenterDataset.profile.displayName,
                defaults: presenterDataset.profile.defaults,
              },
              hasIdentityReferences: presenterDataset.hasIdentityReferences,
              canUsePresenter: presenterDataset.canUsePresenter,
              missingReferences: presenterDataset.missingReferences,
            }
          : null,
        brandSystem,
        layoutBlueprints,
      },
      context,
    );

    const creativePackages: CreativePackage[] = buildCreativePackages({
      editorialPackageId: editorialPackage.id,
      editorialTitle: editorialPackage.editorialTitle,
      editorialFormat: editorialPackage.format,
      slideArtDirections,
      script: script.map((slide) => ({
        index: slide.index,
        body: slide.body,
        title: slide.title,
        claim: slide.claim,
        role: slide.role,
      })),
      compositions: plannerResult.output.compositions as SlideComposition[],
      selectedAssets: selectorResult.output.selectedAssets,
      allMediaAssets: mediaAssets.map((asset) => ({
        id: asset.id,
        fileName: asset.fileName,
        localPath: asset.localPath,
        sourceUrl: asset.sourceUrl,
        alt: asset.alt,
      })),
      presenterDataset,
      presenterEditorialAssetPath: presenterAssetPath,
      storageRoot: storage.root,
      brandSystem,
    });

    const prompts: ComposedSlidePrompt[] = creativePackages.map((pkg) => ({
      slideIndex: pkg.slideIndex,
      generationMode: pkg.generationMode as ComposedSlidePrompt['generationMode'],
      prompt: pkg.prompt,
      negativePrompt: pkg.negativePrompt,
      referenceImagePaths: pkg.referenceImagePaths,
      metadata: pkg.metadata,
    }));

    const saved = await this.creativePlanRepository.upsert({
      organizationId: organization.id,
      editorialPackageId: editorialPackage.id,
      selectedAssets: selectorResult.output.selectedAssets,
      compositions: plannerResult.output.compositions as never,
      prompts: prompts as never,
      creativePackages: creativePackages as never,
      status: 'COMPOSED',
      metadata: {
        engineVersion: usesBlueprintPipeline ? '3.0.0' : '2.4.0',
        editorialDirectorVersion: usesBlueprintPipeline ? 'v3' : 'v1',
        layoutBlueprints: layoutBlueprints ?? [],
        deliveryChannels: editorialDirectorV3?.deliveryChannels ?? ['instagram'],
        primaryDeliveryChannel: editorialDirectorV3?.primaryDeliveryChannel ?? 'instagram',
        storyClassification: editorialDirectorV3?.classification,
        editorialFramePipeline: !usesBlueprintPipeline,
        blueprintPipeline: usesBlueprintPipeline,
        presenterGate: {
          presenterEnabled,
          presenterAssetPath,
          presenterGenerated,
          presenterReused,
          presenterGenerationTime,
        },
        manifestPath: `generated/editorial-packages/${editorialPackage.id}/manifest.json`,
        presenterLoaded: Boolean(presenterDataset),
        presenterHasReferences: presenterDataset?.hasIdentityReferences ?? false,
        presenterCanUse: presenterDataset?.canUsePresenter ?? false,
        presenterMissingReferences: presenterDataset?.missingReferences ?? [],
        referenceBasedGeneration: true,
        brandSystemLoaded: true,
        brandPrimaryColor: brandSystem.brand.primaryColor,
      },
    });

    return toCreativePlanResponse(saved);
  }
}
