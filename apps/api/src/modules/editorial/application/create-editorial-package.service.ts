import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AgentRuntime } from '@baos/agent-runtime';
import {
  buildLayoutBlueprintsFromEditorialPackage,
  deriveSlideArtDirectionsFromBlueprints,
  validateLayoutBlueprints,
} from '@baos/creative-engine';
import {
  ART_DIRECTOR_AGENT_ID,
  EDITORIAL_DIRECTOR_AGENT_ID,
  EDITORIAL_PLANNER_AGENT_ID,
  buildPackageSources,
  mergePackageSources,
  isGenericSourceUrl,
  type ArtDirectorOutput,
  type EditorialDirectorOutput,
  type EditorialPlannerOutput,
} from '@baos/agents';
import { asOrganizationId } from '@baos/shared';
import type { RootConfig } from '../../../config/configuration';
import { AgentBootstrapService } from '../../agent/application/agent-bootstrap.service';
import { DomainProfileService } from '../../domain-config/application/domain-profile.service';
import { ContentItemRepository } from '../../ingestion/infrastructure/content-item.repository';
import { MediaAssetRepository } from '../../ingestion/infrastructure/media-asset.repository';
import { EditorialKnowledgeRepository } from '../../knowledge/infrastructure/editorial-knowledge.repository';
import { OrganizationService } from '../../tenant/organization.service';
import { toEditorialPackageResponse, type EditorialPackageResponse } from './editorial-package.mapper';
import { EditorialPackageRepository } from '../infrastructure/editorial-package.repository';
import { EditorialStyleGuideService } from './editorial-style-guide.service';
import type { CreateEditorialPackageDto } from '../presentation/dto/create-editorial-package.dto';

@Injectable()
export class CreateEditorialPackageService {
  constructor(
    private readonly organizationService: OrganizationService,
    private readonly editorialKnowledgeRepository: EditorialKnowledgeRepository,
    private readonly editorialPackageRepository: EditorialPackageRepository,
    private readonly contentItemRepository: ContentItemRepository,
    private readonly mediaAssetRepository: MediaAssetRepository,
    private readonly domainProfileService: DomainProfileService,
    private readonly editorialStyleGuideService: EditorialStyleGuideService,
    private readonly agentBootstrap: AgentBootstrapService,
    private readonly configService: ConfigService<RootConfig, true>,
  ) {}

  private get runtime(): AgentRuntime {
    return this.agentBootstrap.getRuntime();
  }

  async create(dto: CreateEditorialPackageDto): Promise<EditorialPackageResponse> {
    const ingestion = this.configService.get('ingestion', { infer: true });
    const knowledgeConfig = this.configService.get('knowledge', { infer: true });
    const organization = await this.organizationService.findBySlug(
      ingestion.defaultOrganizationSlug,
    );

    const knowledge = dto.editorialKnowledgeId
      ? await this.editorialKnowledgeRepository.findById(dto.editorialKnowledgeId)
      : await this.editorialKnowledgeRepository.findLatestCompleted(
          organization.id,
          dto.contentItemId,
          knowledgeConfig.processingVersion,
        );

    if (!knowledge || knowledge.organizationId !== organization.id) {
      throw new NotFoundException(
        `Completed EditorialKnowledge not found for content item: ${dto.contentItemId}`,
      );
    }

    if (knowledge.processingStatus !== 'completed') {
      throw new BadRequestException(
        `EditorialKnowledge is not completed (status: ${knowledge.processingStatus})`,
      );
    }

    const contentItem = await this.contentItemRepository.findById(knowledge.contentItemId);
    const mediaAssets = await this.mediaAssetRepository.listByContentItem(knowledge.contentItemId);

    const domainProfile = await this.domainProfileService.getByOrganizationId(organization.id);
    const tenantSlug = domainProfile?.slug ?? 'box-aberto';
    const styleGuide = this.editorialStyleGuideService.loadForTenant(tenantSlug);
    const personaHint = domainProfile?.config.voice?.tone ?? 'informal-técnico';
    const toneHint = domainProfile?.config.voice?.language ?? 'pt-BR';
    const presenterName =
      (domainProfile?.config as { presenter?: { name?: string } } | undefined)?.presenter?.name ??
      'Maya';

    const baselineSources = buildPackageSources({
      contentItem: contentItem
        ? {
            source: contentItem.source,
            sourceUrl: contentItem.sourceUrl,
            title: contentItem.title,
          }
        : null,
      knowledge: {
        references: knowledge.references,
        citations: knowledge.citations,
        translatedTitle: knowledge.translatedTitle,
      },
    });

    const articleSources = baselineSources.filter(
      (source) => source.url && !isGenericSourceUrl(source.url),
    );

    const primarySourceUrl =
      (contentItem?.sourceUrl && !isGenericSourceUrl(contentItem.sourceUrl)
        ? contentItem.sourceUrl
        : articleSources[0]?.url) ?? null;

    if (!primarySourceUrl) {
      throw new BadRequestException(
        'Content item must have a real article source URL — generic homepages are not allowed',
      );
    }

    const primarySourceLabel =
      contentItem?.source || articleSources[0]?.label || 'Fonte original';

    const sourceContext = {
      primarySourceUrl,
      primarySourceLabel,
      availableSources: articleSources.length > 0 ? articleSources : [{ label: primarySourceLabel, url: primarySourceUrl }],
    };

    const context = {
      organizationId: asOrganizationId(organization.id),
      trigger: 'api' as const,
    };

    const editorialConfig = this.configService.get('editorial', { infer: true });
    const useDirectorV3 = editorialConfig.directorVersion === 'v3';

    const directorResult = await this.runtime.execute<unknown, EditorialDirectorOutput>(
      EDITORIAL_DIRECTOR_AGENT_ID,
      {
        editorialKnowledgeId: knowledge.id,
        personaHint,
        toneHint,
      },
      context,
    );

    const plannerResult = await this.runtime.execute<unknown, EditorialPlannerOutput>(
      EDITORIAL_PLANNER_AGENT_ID,
      {
        editorialKnowledgeId: knowledge.id,
        editorialDecision: directorResult.output,
        sourceContext,
        styleGuide,
      },
      context,
    );

    const editorialDecision = directorResult.output;
    const sources = mergePackageSources(plannerResult.output.sources, baselineSources);

    if (sources.length === 0) {
      throw new BadRequestException(
        'Editorial package requires at least one source from ContentItem or EditorialKnowledge',
      );
    }

    let slideArtDirections: ArtDirectorOutput['slideArtDirections'];
    let artConfidence = 1;
    let editorialDirectorV3: ReturnType<typeof buildLayoutBlueprintsFromEditorialPackage> | null =
      null;

    if (useDirectorV3) {
      const directorPlan = buildLayoutBlueprintsFromEditorialPackage({
        decision: editorialDecision,
        slides: plannerResult.output.slides,
        hasMedia: mediaAssets.length > 0,
      });
      const validated = validateLayoutBlueprints(directorPlan.layoutBlueprints);
      editorialDirectorV3 = {
        ...directorPlan,
        layoutBlueprints: validated.blueprints,
      };
      slideArtDirections = deriveSlideArtDirectionsFromBlueprints(
        validated.blueprints.filter((entry) => entry.deliveryChannel === 'instagram'),
      ).map((direction) => ({
        ...direction,
        visualApproach: direction.visualApproach ?? 'VERIFIED_MEDIA',
      }));
      artConfidence = editorialDecision.confidence;
    } else {
      const artResult = await this.runtime.execute<unknown, ArtDirectorOutput>(
        ART_DIRECTOR_AGENT_ID,
        {
          editorialTitle: plannerResult.output.editorialTitle,
          format: editorialDecision.format,
          tone: editorialDecision.tone,
          persona: editorialDecision.persona,
          slides: plannerResult.output.slides,
          hook: plannerResult.output.hook,
          mediaAssets: mediaAssets.map((asset) => ({
            id: asset.id,
            fileName: asset.fileName,
            alt: asset.alt,
            localPath: asset.localPath,
            sourceUrl: asset.sourceUrl,
          })),
          presenterName,
        },
        context,
      );
      slideArtDirections = artResult.output.slideArtDirections;
      artConfidence = artResult.output.confidence;
    }

    const notes = [plannerResult.output.editorialNotes]
      .filter(Boolean)
      .join('\n\n');

    const confidence =
      (editorialDecision.confidence + plannerResult.output.confidence + artConfidence) / 3;

    const record = await this.editorialPackageRepository.create({
      organizationId: organization.id,
      contentItemId: knowledge.contentItemId,
      editorialKnowledgeId: knowledge.id,
      editorialTitle: plannerResult.output.editorialTitle,
      summary: plannerResult.output.summary,
      objective: plannerResult.output.objective,
      format: editorialDecision.format,
      tone: editorialDecision.tone,
      persona: editorialDecision.persona,
      audience: editorialDecision.targetAudience,
      mainMessage: editorialDecision.keyLearning,
      hook: plannerResult.output.hook,
      slideCount: plannerResult.output.slideCount,
      script: plannerResult.output.slides,
      slideArtDirections,
      editorialNotes: notes || null,
      cta: plannerResult.output.cta,
      sources,
      confidence,
      metadata: {
        editorialBrainVersion: useDirectorV3 ? '3.0.0' : '2.3.0',
        ...(editorialDirectorV3 ? { editorialDirectorV3 } : {}),
        factGroundingVersion: '1.0.0',
        copywritingVersion: '1.0.0',
        styleGuideVersion: plannerResult.output.styleGuideVersion,
        forbiddenPhrasesDetected: plannerResult.output.forbiddenPhrasesDetected,
        styleRevisionApplied: plannerResult.output.styleRevisionApplied,
        copyScore: plannerResult.output.copyScore,
        primarySourceUrl,
        editorialDecision,
        groundedClaims: editorialDecision.groundedClaims,
        groundedClaimsUsed: plannerResult.output.groundedClaimsUsed,
        unsupportedClaimsRejected: editorialDecision.unsupportedClaimsRejected,
        editorialRiskLevel: editorialDecision.editorialRiskLevel,
        factConfidence: editorialDecision.factConfidence,
        editorialReasoning: editorialDecision.selectionReason,
        alternativeAngles: editorialDecision.alternativeAngles,
        storyStructure: plannerResult.output.storyStructure,
        conflict: plannerResult.output.conflict,
        revelation: plannerResult.output.revelation,
        keyLearning: plannerResult.output.keyLearning,
        whyNow: plannerResult.output.whyNow,
        hookReasoning: plannerResult.output.hookReasoning,
        mediaAssetsAvailable: mediaAssets.length,
        director: editorialDecision,
        planner: {
          narrative: plannerResult.output.narrative,
          storyStructure: plannerResult.output.storyStructure,
          hookReasoning: plannerResult.output.hookReasoning,
          titleSupportLevel: plannerResult.output.titleSupportLevel,
          hookSupportLevel: plannerResult.output.hookSupportLevel,
          groundedClaimsUsed: plannerResult.output.groundedClaimsUsed,
          slideEvidence: plannerResult.output.slides.map((slide) => ({
            slideIndex: slide.index,
            evidenceLevel: slide.evidenceLevel,
            claim: slide.claim,
            evidenceText: slide.evidenceText,
            sourceUrl: slide.sourceUrl,
            sourceLabel: slide.sourceLabel,
            supportLevel: slide.supportLevel,
          })),
          styleGuideVersion: plannerResult.output.styleGuideVersion,
          forbiddenPhrasesDetected: plannerResult.output.forbiddenPhrasesDetected,
          styleRevisionApplied: plannerResult.output.styleRevisionApplied,
          copyScore: plannerResult.output.copyScore,
          confidence: plannerResult.output.confidence,
        },
        artDirector: useDirectorV3
          ? {
              confidence: artConfidence,
              presenterName,
              verifiedMediaCount: mediaAssets.length,
              source: 'editorial-director-v3',
            }
          : {
              confidence: artConfidence,
              presenterName,
              verifiedMediaCount: mediaAssets.length,
            },
      },
    });

    return toEditorialPackageResponse(record);
  }
}
