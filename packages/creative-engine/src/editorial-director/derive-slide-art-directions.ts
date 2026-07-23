import type { LayoutBlueprint, SlideArtDirection, VisualApproach } from '@baos/domain';

function visualApproachForTemplate(blueprint: LayoutBlueprint): VisualApproach {
  if (blueprint.useVerifiedAssets || blueprint.useRealPhotography) {
    return 'VERIFIED_MEDIA';
  }
  if (blueprint.useDataGraphics || blueprint.template === 'data' || blueprint.template === 'ranking') {
    return 'INFOGRAPHIC';
  }
  if (blueprint.maya.enabled) {
    return 'PRESENTER_EXPLAINER';
  }
  if (blueprint.template === 'meme' || blueprint.template === 'social') {
    return 'ABSTRACT_CONCEPT';
  }
  if (blueprint.template === 'quote' || blueprint.template === 'minimal') {
    return 'EDITORIAL_TEXT';
  }
  return 'VERIFIED_MEDIA';
}

export function deriveSlideArtDirectionsFromBlueprints(
  blueprints: LayoutBlueprint[],
): SlideArtDirection[] {
  return blueprints.map((blueprint) => ({
    slideIndex: blueprint.slideIndex,
    shotType: blueprint.template.replaceAll('_', ' '),
    subject: blueprint.dominantElement,
    background: blueprint.colorMood,
    referenceImageRequired: blueprint.useVerifiedAssets,
    referenceImageHint: blueprint.useVerifiedAssets ? 'Use verified editorial photography' : undefined,
    imagePrompt: [
      blueprint.editorNote,
      `Composition: ${blueprint.composition}`,
      `Dominant: ${blueprint.dominantElement}`,
      `Secondary: ${blueprint.secondaryElement}`,
      `Image style: ${blueprint.imageStyle}`,
    ].join(' '),
    visualApproach: visualApproachForTemplate(blueprint),
  }));
}
