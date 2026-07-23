export const LAYOUT_TEMPLATES = [
  'cover',
  'feature',
  'magazine',
  'editorial',
  'commentary',
  'photo_hero',
  'data',
  'timeline',
  'split',
  'minimal',
  'social',
  'meme',
  'quote',
  'ranking',
  'comparison',
  'poster',
] as const;

export type LayoutTemplate = (typeof LAYOUT_TEMPLATES)[number];
