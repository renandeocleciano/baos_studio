export const EDITORIAL_STRATEGIES = [
  'photo_driven',
  'data_driven',
  'story_driven',
  'presenter_driven',
  'emotion_driven',
  'meme_driven',
  'timeline_driven',
  'quote_driven',
  'mixed',
] as const;

export type EditorialStrategy = (typeof EDITORIAL_STRATEGIES)[number];
