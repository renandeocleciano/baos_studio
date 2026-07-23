export { BrandSystemLoader, DEFAULT_BOX_ABERTO_BRAND_SYSTEM, brandSystemToGuidelines } from './brand/brand-system-loader';
export {
  ensurePresenterEditorialAsset,
  PresenterAssetGateError,
  PRESENTER_GENERATED_SUBDIR,
  type PresenterAssetGateResult,
  type PresenterAssetGateLogger,
} from './presenter/presenter-asset-gate';
export {
  buildInitialManifest,
  writeEditorialManifest,
  readEditorialManifest,
  updateEditorialManifest,
  manifestRelativePath,
  type EditorialPipelineManifest,
} from './presenter/editorial-manifest';
export { PresenterDatasetLoader, type PresenterDataset, type PresenterProfile, type PresenterDatasetLoaderOptions } from './presenter/presenter-dataset-loader';
export { savePresenterVisualMemory } from './presenter/visual-memory';
export { selectSlideAssets, type MediaAssetInput } from './asset-selector/select-slide-assets';
export { planSlideCompositions, buildEditorialFrameBrief } from './composition-planner/plan-slide-compositions';
export { composeSlidePrompts } from './prompt-composer/compose-slide-prompts';
export { buildCreativePackages, buildImagePrompt, BOX_ABERTO_BRAND_GUIDELINES } from './creative-package/build-creative-packages';
export { renderFinalSlide } from './carousel-renderer/render-final-slide';
export { passthroughFinalSlide } from './carousel-renderer/passthrough-final-slide';
export { buildInfographicSvg } from './infographic/build-infographic-svg';
export { runQualityGate, type CreativeQualityAssessment } from './quality-gate/run-quality-gate';
export {
  runCarouselPresenterQualityGate,
  type CarouselPresenterAssessment,
} from './quality-gate/run-carousel-presenter-quality-gate';
export {
  detectRedPresenceInImage,
  detectPresenterPresenceInSlide,
  estimatePresenterDominanceInSlide,
} from './quality-gate/analyze-slide-image';
export {
  planCarouselPresenterAssignments,
  resolveSlidePresenterStrategy,
  maxSizePercentForMode,
  MAX_MAYA_SLIDES_PER_CAROUSEL,
  MAYA_POSE_VARIANTS,
} from './presenter/presenter-strategy-policy';
export {
  buildLayoutBlueprintsFromEditorialPackage,
  mapFormatToStoryType,
  inferEditorialTone,
  inferEditorialStrategy,
  inferDeliveryChannels,
} from './editorial-director/build-layout-blueprints';
export {
  validateLayoutBlueprints,
  filterRenderableBlueprints,
  normalizeLayoutBlueprint,
  defaultBrandingBlueprint,
} from './editorial-director/validate-layout-blueprint';
export { executeLayoutBlueprints } from './editorial-director/execute-layout-blueprint';
export { translateBlueprintToPrompt } from './editorial-director/translate-blueprint-to-prompt';
export { deriveSlideArtDirectionsFromBlueprints } from './editorial-director/derive-slide-art-directions';
export {
  getAllowedTemplatesForStoryType,
  getDefaultMayaPolicy,
  getStoryTypePolicy,
  isTemplateAllowedForStoryType,
} from './editorial-director/story-type-template-registry';
export {
  DELIVERY_CHANNEL_PROFILES,
  getDeliveryChannelProfile,
  isRenderSupportedChannel,
} from './editorial-director/delivery-channel-profiles';
export type { PresenterDatasetContext } from './presenter/presenter-dataset-loader';
export type { SlideScriptContext } from './types';
export {
  CAROUSEL_WIDTH,
  CAROUSEL_HEIGHT,
  buildPartialAssetRelativePath,
  buildFinalSlideRelativePath,
} from './paths';
