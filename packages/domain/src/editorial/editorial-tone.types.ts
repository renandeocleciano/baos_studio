export const EDITORIAL_TONES = [
  'serious',
  'technical',
  'premium',
  'dramatic',
  'celebratory',
  'excited',
  'nostalgic',
  'humorous',
  'controversial',
  'investigative',
  'emotional',
  'educational',
  'neutral',
  'journalistic',
  'casual',
  'playful',
] as const;

export type EditorialTone = (typeof EDITORIAL_TONES)[number];
