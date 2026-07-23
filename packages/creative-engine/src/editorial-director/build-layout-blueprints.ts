import type {
  DeliveryChannel,
  EditorialDecision,
  EditorialFormat,
  EditorialStrategy,
  EditorialTone,
  LayoutBlueprint,
  SlideScript,
  StoryClassification,
  StoryType,
} from '@baos/domain';
import { getDefaultMayaPolicy, getDefaultTemplateForStoryType } from './story-type-template-registry';
import { getDeliveryChannelProfile } from './delivery-channel-profiles';
import { defaultBrandingBlueprint } from './validate-layout-blueprint';

const FORMAT_TO_STORY_TYPE: Record<EditorialFormat, StoryType> = {
  NEWS: 'BREAKING_NEWS',
  EXPLAINER: 'EXPLAINER',
  HISTORICAL_COMPARISON: 'COMPARISON',
  TECHNICAL_ANALYSIS: 'TECHNICAL_ANALYSIS',
  TIMELINE: 'TIMELINE',
  CURIOSITY: 'FUN_FACT',
};

const TONE_KEYWORDS: Array<{ match: RegExp; tone: EditorialTone }> = [
  { match: /humor|engra|meme/i, tone: 'humorous' },
  { match: /técnic|technical|data/i, tone: 'technical' },
  { match: /dram|tens/i, tone: 'dramatic' },
  { match: /premium|magaz/i, tone: 'premium' },
  { match: /nostalg/i, tone: 'nostalgic' },
  { match: /polêmic|controvers/i, tone: 'controversial' },
  { match: /emoc/i, tone: 'emotional' },
];

export function mapFormatToStoryType(format: EditorialFormat): StoryType {
  return FORMAT_TO_STORY_TYPE[format] ?? 'EXPLAINER';
}

export function inferEditorialTone(decision: EditorialDecision): EditorialTone {
  const combined = `${decision.tone} ${decision.emotionalTone}`;
  for (const entry of TONE_KEYWORDS) {
    if (entry.match.test(combined)) return entry.tone;
  }
  return 'journalistic';
}

export function inferEditorialStrategy(storyType: StoryType): EditorialStrategy {
  switch (storyType) {
    case 'BREAKING_NEWS':
    case 'DRIVER_FOCUS':
    case 'TEAM_FOCUS':
      return 'photo_driven';
    case 'DATA_STORY':
    case 'STAT_CARD':
    case 'TOP_LIST':
      return 'data_driven';
    case 'MEME':
    case 'FUN_FACT':
      return 'meme_driven';
    case 'TIMELINE':
    case 'HISTORY':
    case 'THROWBACK':
      return 'timeline_driven';
    case 'QUOTE':
      return 'quote_driven';
    case 'HOT_TAKE':
    case 'REACTION':
    case 'EDITORIAL':
      return 'presenter_driven';
    default:
      return 'story_driven';
  }
}

export function inferDeliveryChannels(storyType: StoryType): DeliveryChannel[] {
  const channels: DeliveryChannel[] = ['instagram'];
  if (['MEME', 'HOT_TAKE', 'QUICK_FACT', 'FUN_FACT'].includes(storyType)) {
    channels.push('x', 'threads');
  }
  if (['TECHNICAL_ANALYSIS', 'DATA_STORY', 'EDITORIAL'].includes(storyType)) {
    channels.push('linkedin');
  }
  if (['SHORT_VIDEO', 'RACE_RECAP', 'REACTION'].includes(storyType)) {
    channels.push('tiktok', 'youtube_shorts');
  }
  return [...new Set(channels)];
}

function editorNoteForSlide(input: {
  storyType: StoryType;
  editorialTone: EditorialTone;
  slideRole?: string;
  slideIndex: number;
  totalSlides: number;
}): string {
  if (input.storyType === 'BREAKING_NEWS' && input.slideIndex === 1) {
    return 'Esta página deve transmitir urgência editorial. A fotografia da notícia domina; Maya não aparece.';
  }
  if (input.storyType === 'MEME') {
    return 'Esta peça deve gerar compartilhamento. Priorizar humor visual acima da informação densa.';
  }
  if (input.storyType === 'HOT_TAKE' && input.slideIndex === input.totalSlides) {
    return 'Fechamento com opinião clara. Maya pode aparecer pequena como comentarista, nunca protagonista.';
  }
  if (input.slideRole === 'revelation') {
    return 'Esta página deve transmitir tensão. O leitor percebe visualmente o conflito antes de ler o texto.';
  }
  return 'Frame editorial premium Box Aberto. Conteúdo protagonista, identidade de revista motorsport.';
}

function buildSlideBlueprint(input: {
  slide: SlideScript;
  slideIndex: number;
  totalSlides: number;
  channel: DeliveryChannel;
  storyType: StoryType;
  editorialTone: EditorialTone;
  editorialStrategy: EditorialStrategy;
  hasMedia: boolean;
}): LayoutBlueprint {
  const template = getDefaultTemplateForStoryType(input.storyType);
  const mayaDefaults = getDefaultMayaPolicy(input.storyType);
  const channelProfile = getDeliveryChannelProfile(input.channel);
  const mayaOnClosing =
    input.slideIndex === input.totalSlides &&
    ['HOT_TAKE', 'EDITORIAL', 'EXPLAINER', 'REACTION'].includes(input.storyType);

  const mayaEnabled =
    mayaDefaults.enabled &&
    mayaOnClosing &&
    input.channel === 'instagram' &&
    input.editorialStrategy === 'presenter_driven';

  return {
    slideIndex: input.slideIndex,
    deliveryChannel: input.channel,
    aspectRatio: channelProfile.defaultAspectRatio,
    storyType: input.storyType,
    editorialTone: input.editorialTone,
    editorialStrategy: input.editorialStrategy,
    template: input.channel === 'x' && input.storyType === 'MEME' ? 'meme' : template,
    reason: `Slide ${input.slideIndex} for ${input.storyType} on ${input.channel}`,
    editorNote: editorNoteForSlide({
      storyType: input.storyType,
      editorialTone: input.editorialTone,
      slideRole: input.slide.role,
      slideIndex: input.slideIndex,
      totalSlides: input.totalSlides,
    }),
    visualPriority:
      input.editorialStrategy === 'photo_driven'
        ? ['photography', 'headline', 'brand']
        : input.editorialStrategy === 'data_driven'
          ? ['data', 'headline', 'photography']
          : ['headline', 'photography', 'brand'],
    dominantElement:
      input.editorialStrategy === 'data_driven' ? 'data visualization' : 'editorial photography',
    secondaryElement: 'Box Aberto typography',
    composition: `Premium ${template.replaceAll('_', ' ')} layout for ${input.channel}`,
    spacing: 'generous editorial negative space',
    colorMood: 'dark premium with Box Aberto red accents',
    imageStyle: 'cinematic motorsport magazine photography',
    maya: {
      enabled: mayaEnabled,
      reason: mayaEnabled
        ? 'Comentário editorial de fechamento'
        : 'Conteúdo e fotografia lideram este frame',
      mode: mayaDefaults.mode,
      maxSizePercent: mayaEnabled ? mayaDefaults.maxSizePercent : 0,
    },
    branding: defaultBrandingBlueprint(),
    typographyHierarchy: 'headline dominant, body secondary, brand discreet',
    negativeSpace: 'intentional magazine breathing room',
    useRealPhotography: input.hasMedia || input.editorialStrategy === 'photo_driven',
    useDataGraphics: input.editorialStrategy === 'data_driven',
    useVerifiedAssets: input.hasMedia,
  };
}

export function buildLayoutBlueprintsFromEditorialPackage(input: {
  decision: EditorialDecision;
  slides: SlideScript[];
  hasMedia: boolean;
  storyType?: StoryType;
  editorialTone?: EditorialTone;
  editorialStrategy?: EditorialStrategy;
  deliveryChannels?: DeliveryChannel[];
}): {
  classification: StoryClassification;
  editorialTone: EditorialTone;
  editorialStrategy: EditorialStrategy;
  primaryDeliveryChannel: DeliveryChannel;
  deliveryChannels: DeliveryChannel[];
  layoutBlueprints: LayoutBlueprint[];
} {
  const storyType = input.storyType ?? mapFormatToStoryType(input.decision.format);
  const editorialTone = input.editorialTone ?? inferEditorialTone(input.decision);
  const editorialStrategy = input.editorialStrategy ?? inferEditorialStrategy(storyType);
  const deliveryChannels = input.deliveryChannels ?? inferDeliveryChannels(storyType);
  const totalSlides = input.slides.length;

  const instagramBlueprints = input.slides.map((slide) =>
    buildSlideBlueprint({
      slide,
      slideIndex: slide.index,
      totalSlides,
      channel: 'instagram',
      storyType,
      editorialTone,
      editorialStrategy,
      hasMedia: input.hasMedia,
    }),
  );

  const extraBlueprints: LayoutBlueprint[] = [];
  for (const channel of deliveryChannels) {
    if (channel === 'instagram') continue;
    const teaserSlide = input.slides[0];
    if (!teaserSlide) continue;
    extraBlueprints.push(
      buildSlideBlueprint({
        slide: teaserSlide,
        slideIndex: teaserSlide.index,
        totalSlides: 1,
        channel,
        storyType,
        editorialTone,
        editorialStrategy,
        hasMedia: input.hasMedia,
      }),
    );
  }

  return {
    classification: {
      storyType,
      confidence: input.decision.confidence,
      reason: input.decision.selectionReason,
    },
    editorialTone,
    editorialStrategy,
    primaryDeliveryChannel: 'instagram',
    deliveryChannels,
    layoutBlueprints: [...instagramBlueprints, ...extraBlueprints],
  };
}
