import type { BrandSystem, CreativeReferenceImage, LayoutBlueprint } from '@baos/domain';
import { DEFAULT_BOX_ABERTO_BRAND_SYSTEM } from '../brand/brand-system-loader';

export function translateBlueprintToPrompt(input: {
  blueprint: LayoutBlueprint;
  slideText: string;
  requiredText: string;
  availableAssets: CreativeReferenceImage[];
  brandSystem?: BrandSystem;
  usePresenter: boolean;
}): { prompt: string; negativePrompt: string } {
  const brand = input.brandSystem ?? DEFAULT_BOX_ABERTO_BRAND_SYSTEM;
  const assetList =
    input.availableAssets.length > 0
      ? input.availableAssets.map((ref, index) => `${index + 1}. ${ref.label ?? ref.role}`).join('\n')
      : 'Use cinematic motorsport photography aligned with the blueprint.';

  const mayaBlock = input.blueprint.maya.enabled
    ? [
        'Maya Tavares (Box Aberto editorial journalist): execute blueprint presenter placement only.',
        `Mode: ${input.blueprint.maya.mode} — max ${input.blueprint.maya.maxSizePercent}% of frame.`,
        'She is never the protagonist. Journalism, not influencer.',
        'Prefer bust, picture-in-picture, commentator window or lower third.',
      ].join('\n')
    : 'No presenter in this frame. Content and photography lead entirely.';

  const prompt = [
    'You are executing a Layout Blueprint for Box Aberto premium motorsport media.',
    'Do not invent layout, composition or hierarchy. Follow the blueprint exactly.',
    '',
    `Delivery channel: ${input.blueprint.deliveryChannel} (${input.blueprint.aspectRatio})`,
    `Story type: ${input.blueprint.storyType}`,
    `Template: ${input.blueprint.template}`,
    `Editorial tone: ${input.blueprint.editorialTone}`,
    `Editorial strategy: ${input.blueprint.editorialStrategy}`,
    '',
    'Editor note (mandatory creative intent):',
    input.blueprint.editorNote,
    '',
    'Blueprint execution:',
    `- Reason: ${input.blueprint.reason}`,
    `- Dominant element: ${input.blueprint.dominantElement}`,
    `- Secondary element: ${input.blueprint.secondaryElement}`,
    `- Composition: ${input.blueprint.composition}`,
    `- Spacing: ${input.blueprint.spacing}`,
    `- Color mood: ${input.blueprint.colorMood}`,
    `- Image style: ${input.blueprint.imageStyle}`,
    `- Typography hierarchy: ${input.blueprint.typographyHierarchy}`,
    `- Negative space: ${input.blueprint.negativeSpace}`,
    `- Visual priority: ${input.blueprint.visualPriority.join(' → ')}`,
  `- Use real photography: ${input.blueprint.useRealPhotography}`,
    `- Use data graphics: ${input.blueprint.useDataGraphics}`,
    `- Use verified assets: ${input.blueprint.useVerifiedAssets}`,
    '',
    'Brand identity (Box Aberto — always dominant):',
    `- Organization: ${brand.brand.name}`,
    `- Red accent: ${input.blueprint.branding.primaryColor || brand.brand.primaryColor}`,
    `- Palette: ${input.blueprint.branding.palette.join(', ')}`,
    `- Mood: ${input.blueprint.branding.mood}`,
    '',
    'Reference assets:',
    assetList,
    '',
    mayaBlock,
    '',
    `Mandatory text (integrated, never cropped): "${input.requiredText}"`,
    `Full copy:\n"${input.slideText}"`,
    '',
    ...brand.rules.map((rule) => `- ${rule}`),
  ].join('\n');

  const negativePrompt = [
    ...input.blueprint.branding.avoid,
    'invented layout',
    'changed composition',
    'ignored editor note',
    'blank canvas',
    'powerpoint',
    'canva template',
    'youtube thumbnail',
    'influencer pose',
    'dominant presenter',
    'fake logo',
    'illegible typography',
  ].join(', ');

  return { prompt, negativePrompt };
}
