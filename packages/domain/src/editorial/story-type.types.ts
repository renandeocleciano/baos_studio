export const STORY_TYPES = [
  'BREAKING_NEWS',
  'MATCH_ANALYSIS',
  'RACE_RECAP',
  'TEAM_FOCUS',
  'DRIVER_FOCUS',
  'TECHNICAL_ANALYSIS',
  'DATA_STORY',
  'TIMELINE',
  'EXPLAINER',
  'QUOTE',
  'STAT_CARD',
  'QUICK_FACT',
  'COMPARISON',
  'BEFORE_AFTER',
  'TOP_LIST',
  'FUN_FACT',
  'PADDOCK',
  'HISTORY',
  'THROWBACK',
  'REACTION',
  'HOT_TAKE',
  'EDITORIAL',
  'MEME',
  'SOCIAL_POST',
  'SHORT_VIDEO',
  'THREAD',
  'QUESTION',
  'COMMUNITY_POST',
  'MARKETING',
  'SPONSORED',
  'CUSTOM',
] as const;

export type StoryType = (typeof STORY_TYPES)[number];

export interface StoryClassification {
  storyType: StoryType;
  confidence: number;
  reason: string;
}
