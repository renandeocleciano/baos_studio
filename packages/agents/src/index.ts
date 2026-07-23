import type { AgentRegistry } from '@baos/agent-runtime';
import {
  createCollectFormula1Agent,
  type CollectFormula1Ports,
} from './collect-formula1/agent';
import {
  createKnowledgeExtractorAgent,
  type KnowledgeExtractorConfig,
  type KnowledgeExtractorPorts,
} from './knowledge-extractor/agent';
import {
  createEditorialDirectorAgent,
  type EditorialDirectorConfig,
  type EditorialDirectorPorts,
} from './editorial-director/agent';
import {
  createEditorialPlannerAgent,
  type EditorialPlannerConfig,
  type EditorialPlannerPorts,
} from './editorial-planner/agent';
import {
  createArtDirectorAgent,
  type ArtDirectorConfig,
} from './art-director/agent';
import {
  createImageGeneratorAgent,
  type ImageGeneratorConfig,
} from './image-generator/agent';
import { createAssetSelectorAgent } from './creative/asset-selector/agent';
import { createCompositionPlannerAgent } from './creative/composition-planner/agent';
import { createPromptComposerAgent } from './creative/prompt-composer/agent';
import { createCarouselRendererAgent } from './creative/carousel-renderer/agent';

export {
  COLLECT_FORMULA1_AGENT_ID,
  collectFormula1InputSchema,
  collectFormula1OutputSchema,
  createCollectFormula1Agent,
  type CollectFormula1Input,
  type CollectFormula1Output,
  type CollectFormula1Ports,
} from './collect-formula1/agent';

export {
  KNOWLEDGE_EXTRACTOR_AGENT_ID,
  createKnowledgeExtractorAgent,
  knowledgeExtractorContext,
  type ContentItemSnapshot,
  type KnowledgeExtractorConfig,
  type KnowledgeExtractorPorts,
} from './knowledge-extractor/agent';

export {
  knowledgeExtractionInputSchema,
  knowledgeExtractionOutputSchema,
  knowledgeExtractionLlmOutputSchema,
  validateKnowledgeExtractionLlmOutput,
  assertNoEditorialDecisions,
  type KnowledgeExtractionInput,
  type KnowledgeExtractionOutput,
  type KnowledgeExtractionLlmOutput,
} from './knowledge-extractor/schema';

export {
  EDITORIAL_DIRECTOR_AGENT_ID,
  createEditorialDirectorAgent,
  type EditorialDirectorConfig,
  type EditorialDirectorPorts,
} from './editorial-director/agent';

export {
  editorialDirectorInputSchema,
  editorialDirectorOutputSchema,
  type EditorialDirectorInput,
  type EditorialDirectorOutput,
} from './editorial-director/schema';

export {
  EDITORIAL_PLANNER_AGENT_ID,
  createEditorialPlannerAgent,
  type EditorialPlannerConfig,
  type EditorialPlannerPorts,
} from './editorial-planner/agent';

export {
  editorialPlannerInputSchema,
  editorialPlannerOutputSchema,
  type EditorialPlannerInput,
  type EditorialPlannerOutput,
} from './editorial-planner/schema';

export {
  ART_DIRECTOR_AGENT_ID,
  createArtDirectorAgent,
  type ArtDirectorConfig,
} from './art-director/agent';

export {
  artDirectorInputSchema,
  artDirectorOutputSchema,
  assertNoImageGeneration,
  type ArtDirectorInput,
  type ArtDirectorOutput,
} from './art-director/schema';

export {
  CREATIVE_IMAGE_GENERATOR_AGENT_ID,
  createImageGeneratorAgent,
  type ImageGeneratorConfig,
} from './image-generator/agent';

export {
  referenceImageGeneratorInputSchema,
  referenceImageGeneratorOutputSchema,
  type ReferenceImageGeneratorInput,
  type ReferenceImageGeneratorOutput,
} from './image-generator/schema-v3';

export {
  CREATIVE_ASSET_SELECTOR_AGENT_ID,
  createAssetSelectorAgent,
} from './creative/asset-selector/agent';

export {
  assetSelectorInputSchema,
  assetSelectorOutputSchema,
  type AssetSelectorInput,
  type AssetSelectorOutput,
} from './creative/asset-selector/schema';

export {
  CREATIVE_COMPOSITION_PLANNER_AGENT_ID,
  createCompositionPlannerAgent,
} from './creative/composition-planner/agent';

export {
  compositionPlannerInputSchema,
  compositionPlannerOutputSchema,
  type CompositionPlannerInput,
  type CompositionPlannerOutput,
} from './creative/composition-planner/schema';

export {
  CREATIVE_PROMPT_COMPOSER_AGENT_ID,
  createPromptComposerAgent,
} from './creative/prompt-composer/agent';

export {
  promptComposerInputSchema,
  promptComposerOutputSchema,
  type PromptComposerInput,
  type PromptComposerOutput,
} from './creative/prompt-composer/schema';

export {
  CREATIVE_CAROUSEL_RENDERER_AGENT_ID,
  createCarouselRendererAgent,
} from './creative/carousel-renderer/agent';

export {
  carouselRendererInputSchema,
  carouselRendererOutputSchema,
  type CarouselRendererInput,
  type CarouselRendererOutput,
} from './creative/carousel-renderer/schema';

export {
  type EditorialKnowledgeSnapshot,
  serializeKnowledgeForPrompt,
} from './shared/editorial-knowledge-snapshot';

export {
  editorialDecisionSchema,
  alternativeAngleSchema,
  storyStructureSchema,
  assertValidEditorialDecision,
  normalizeEditorialDecision,
  normalizeFactGrounding,
} from './shared/editorial-decision.schema';

export {
  groundedClaimSchema,
  claimSourceTypeSchema,
  claimSupportLevelSchema,
  editorialRiskLevelSchema,
  factGroundingFieldsSchema,
} from './shared/grounded-claim.schema';

export {
  buildPackageSources,
  mergePackageSources,
  type EditorialSourceInput,
  type PackageSourceContext,
} from './shared/package-sources';

export {
  isGenericSourceUrl,
  resolveArticleSourceUrl,
  filterArticleSources,
} from './shared/source-discipline';

export {
  assertFactGroundedDecision,
  assertSlideLanguageMatchesSupport,
  enforceArtDirectionGrounding,
  computeFactConfidence,
  type MediaAssetRef,
  type VisualApproach,
} from './shared/fact-grounding';

export {
  enforcePlannerCopyGrounding,
  assertPlannerCopyGrounding,
  assertCopyLanguageMatchesSupport,
  assertDiscussionCta,
  assertGranularSlideClaims,
  assertNoBannedCopyPhrases,
  type PlannerSourceContext,
  type CopySupportLevel,
} from './shared/copy-grounding';

export {
  BOX_ABERTO_EDITORIAL_STYLE_GUIDE_V1,
} from './shared/editorial-style-guide.defaults';

export {
  editorialStyleGuideSchema,
} from './shared/editorial-style-guide.schema';

export {
  loadEditorialStyleGuideForTenant,
  loadEditorialStyleGuideFromFile,
} from './shared/editorial-style-guide.loader';

export {
  detectForbiddenPhrases,
  detectPlannerForbiddenPhrases,
  computeCopyScore,
  needsStyleRevision,
  buildStyleGuidePromptSection,
  attachStyleMetadata,
  assertStyleGuideCompliance,
} from './shared/style-guide';

export interface RegisterAgentsOptions {
  knowledgeExtractor: {
    ports: KnowledgeExtractorPorts;
    config: KnowledgeExtractorConfig;
  };
  collectFormula1: {
    ports: CollectFormula1Ports;
  };
  editorialDirector: {
    ports: EditorialDirectorPorts;
    config: EditorialDirectorConfig;
  };
  editorialPlanner: {
    ports: EditorialPlannerPorts;
    config: EditorialPlannerConfig;
  };
  artDirector: {
    config: ArtDirectorConfig;
  };
  imageGenerator: {
    config: ImageGeneratorConfig;
  };
}

export function registerPlatformAgents(
  registry: AgentRegistry,
  options: RegisterAgentsOptions,
): void {
  registry.register(createKnowledgeExtractorAgent(
    options.knowledgeExtractor.ports,
    options.knowledgeExtractor.config,
  ));
  registry.register(createCollectFormula1Agent(options.collectFormula1.ports));
  registry.register(createEditorialDirectorAgent(
    options.editorialDirector.ports,
    options.editorialDirector.config,
  ));
  registry.register(createEditorialPlannerAgent(
    options.editorialPlanner.ports,
    options.editorialPlanner.config,
  ));
  registry.register(createArtDirectorAgent(options.artDirector.config));
  registry.register(createAssetSelectorAgent());
  registry.register(createCompositionPlannerAgent());
  registry.register(createPromptComposerAgent());
  registry.register(createImageGeneratorAgent(options.imageGenerator.config));
  registry.register(createCarouselRendererAgent());
}
