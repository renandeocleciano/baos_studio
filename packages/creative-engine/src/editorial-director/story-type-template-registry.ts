import type { LayoutTemplate, MayaBlueprint, StoryType } from '@baos/domain';

export interface StoryTypeTemplatePolicy {
  allowedTemplates: LayoutTemplate[];
  defaultTemplate: LayoutTemplate;
  defaultMaya: Pick<MayaBlueprint, 'enabled' | 'mode' | 'maxSizePercent'>;
}

const MAYA_OFF: Pick<MayaBlueprint, 'enabled' | 'mode' | 'maxSizePercent'> = {
  enabled: false,
  mode: 'NO_PRESENTER',
  maxSizePercent: 0,
};

const MAYA_COMMENTARY: Pick<MayaBlueprint, 'enabled' | 'mode' | 'maxSizePercent'> = {
  enabled: true,
  mode: 'COMMENTATOR_WINDOW',
  maxSizePercent: 18,
};

const MAYA_SIGNATURE: Pick<MayaBlueprint, 'enabled' | 'mode' | 'maxSizePercent'> = {
  enabled: true,
  mode: 'EDITORIAL_SIGNATURE',
  maxSizePercent: 12,
};

const DEFAULT_POLICY: StoryTypeTemplatePolicy = {
  allowedTemplates: ['editorial', 'magazine', 'feature', 'cover'],
  defaultTemplate: 'editorial',
  defaultMaya: MAYA_OFF,
};

const STORY_TYPE_POLICIES: Record<StoryType, StoryTypeTemplatePolicy> = {
  BREAKING_NEWS: {
    allowedTemplates: ['photo_hero', 'cover', 'minimal'],
    defaultTemplate: 'photo_hero',
    defaultMaya: MAYA_OFF,
  },
  MATCH_ANALYSIS: {
    allowedTemplates: ['magazine', 'editorial', 'split', 'data'],
    defaultTemplate: 'magazine',
    defaultMaya: MAYA_SIGNATURE,
  },
  RACE_RECAP: {
    allowedTemplates: ['feature', 'magazine', 'timeline', 'photo_hero'],
    defaultTemplate: 'feature',
    defaultMaya: MAYA_OFF,
  },
  TEAM_FOCUS: {
    allowedTemplates: ['feature', 'photo_hero', 'editorial'],
    defaultTemplate: 'feature',
    defaultMaya: MAYA_OFF,
  },
  DRIVER_FOCUS: {
    allowedTemplates: ['photo_hero', 'feature', 'poster'],
    defaultTemplate: 'photo_hero',
    defaultMaya: MAYA_OFF,
  },
  TECHNICAL_ANALYSIS: {
    allowedTemplates: ['data', 'editorial', 'split', 'magazine'],
    defaultTemplate: 'data',
    defaultMaya: MAYA_OFF,
  },
  DATA_STORY: {
    allowedTemplates: ['data', 'ranking', 'comparison'],
    defaultTemplate: 'data',
    defaultMaya: MAYA_OFF,
  },
  TIMELINE: {
    allowedTemplates: ['timeline', 'magazine', 'split'],
    defaultTemplate: 'timeline',
    defaultMaya: MAYA_OFF,
  },
  EXPLAINER: {
    allowedTemplates: ['magazine', 'editorial', 'feature', 'commentary'],
    defaultTemplate: 'magazine',
    defaultMaya: MAYA_COMMENTARY,
  },
  QUOTE: {
    allowedTemplates: ['quote', 'minimal', 'editorial'],
    defaultTemplate: 'quote',
    defaultMaya: MAYA_OFF,
  },
  STAT_CARD: {
    allowedTemplates: ['data', 'minimal', 'social'],
    defaultTemplate: 'data',
    defaultMaya: MAYA_OFF,
  },
  QUICK_FACT: {
    allowedTemplates: ['social', 'minimal', 'data'],
    defaultTemplate: 'social',
    defaultMaya: MAYA_OFF,
  },
  COMPARISON: {
    allowedTemplates: ['comparison', 'split', 'data'],
    defaultTemplate: 'comparison',
    defaultMaya: MAYA_OFF,
  },
  BEFORE_AFTER: {
    allowedTemplates: ['split', 'comparison', 'photo_hero'],
    defaultTemplate: 'split',
    defaultMaya: MAYA_OFF,
  },
  TOP_LIST: {
    allowedTemplates: ['ranking', 'data', 'magazine'],
    defaultTemplate: 'ranking',
    defaultMaya: MAYA_OFF,
  },
  FUN_FACT: {
    allowedTemplates: ['social', 'meme', 'minimal'],
    defaultTemplate: 'social',
    defaultMaya: MAYA_OFF,
  },
  PADDOCK: {
    allowedTemplates: ['photo_hero', 'feature', 'editorial'],
    defaultTemplate: 'photo_hero',
    defaultMaya: MAYA_OFF,
  },
  HISTORY: {
    allowedTemplates: ['magazine', 'timeline', 'photo_hero'],
    defaultTemplate: 'magazine',
    defaultMaya: MAYA_OFF,
  },
  THROWBACK: {
    allowedTemplates: ['magazine', 'photo_hero', 'poster'],
    defaultTemplate: 'magazine',
    defaultMaya: MAYA_OFF,
  },
  REACTION: {
    allowedTemplates: ['commentary', 'editorial', 'photo_hero'],
    defaultTemplate: 'commentary',
    defaultMaya: MAYA_COMMENTARY,
  },
  HOT_TAKE: {
    allowedTemplates: ['commentary', 'editorial', 'social'],
    defaultTemplate: 'commentary',
    defaultMaya: MAYA_COMMENTARY,
  },
  EDITORIAL: {
    allowedTemplates: ['editorial', 'magazine', 'commentary'],
    defaultTemplate: 'editorial',
    defaultMaya: MAYA_SIGNATURE,
  },
  MEME: {
    allowedTemplates: ['meme', 'social'],
    defaultTemplate: 'meme',
    defaultMaya: MAYA_OFF,
  },
  SOCIAL_POST: {
    allowedTemplates: ['social', 'minimal', 'cover'],
    defaultTemplate: 'social',
    defaultMaya: MAYA_OFF,
  },
  SHORT_VIDEO: {
    allowedTemplates: ['cover', 'poster', 'photo_hero'],
    defaultTemplate: 'cover',
    defaultMaya: MAYA_OFF,
  },
  THREAD: {
    allowedTemplates: ['minimal', 'social', 'editorial', 'data'],
    defaultTemplate: 'minimal',
    defaultMaya: MAYA_OFF,
  },
  QUESTION: {
    allowedTemplates: ['social', 'minimal', 'quote'],
    defaultTemplate: 'social',
    defaultMaya: MAYA_OFF,
  },
  COMMUNITY_POST: {
    allowedTemplates: ['social', 'minimal', 'quote'],
    defaultTemplate: 'social',
    defaultMaya: MAYA_OFF,
  },
  MARKETING: {
    allowedTemplates: ['cover', 'poster', 'feature'],
    defaultTemplate: 'cover',
    defaultMaya: MAYA_OFF,
  },
  SPONSORED: {
    allowedTemplates: ['feature', 'cover', 'editorial'],
    defaultTemplate: 'feature',
    defaultMaya: MAYA_OFF,
  },
  CUSTOM: {
    allowedTemplates: ['editorial', 'magazine', 'feature', 'cover', 'social'],
    defaultTemplate: 'editorial',
    defaultMaya: MAYA_OFF,
  },
};

export function getStoryTypePolicy(storyType: StoryType): StoryTypeTemplatePolicy {
  return STORY_TYPE_POLICIES[storyType] ?? DEFAULT_POLICY;
}

export function getAllowedTemplatesForStoryType(storyType: StoryType): LayoutTemplate[] {
  return getStoryTypePolicy(storyType).allowedTemplates;
}

export function getDefaultMayaPolicy(
  storyType: StoryType,
): Pick<MayaBlueprint, 'enabled' | 'mode' | 'maxSizePercent'> {
  return getStoryTypePolicy(storyType).defaultMaya;
}

export function getDefaultTemplateForStoryType(storyType: StoryType): LayoutTemplate {
  return getStoryTypePolicy(storyType).defaultTemplate;
}

export function isTemplateAllowedForStoryType(
  storyType: StoryType,
  template: LayoutTemplate,
): boolean {
  return getAllowedTemplatesForStoryType(storyType).includes(template);
}
