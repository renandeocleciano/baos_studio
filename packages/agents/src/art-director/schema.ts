import { z } from 'zod';
import { EDITORIAL_FORMATS } from '@baos/domain';

const slideInputSchema = z.object({
  index: z.number().int().positive(),
  title: z.string().optional(),
  body: z.string().min(1),
  notes: z.string().optional(),
  sourceRefs: z.array(z.string()).optional(),
  primarySupportLevel: z.enum(['EXPLICIT', 'INFERRED', 'CONCEPTUAL']).optional(),
  groundedClaimRefs: z.array(z.string()).optional(),
});

const mediaAssetRefSchema = z.object({
  id: z.string().uuid(),
  fileName: z.string(),
  alt: z.string().nullable().optional(),
  localPath: z.string(),
  sourceUrl: z.string(),
});

export const artDirectorInputSchema = z.object({
  editorialTitle: z.string(),
  format: z.enum(EDITORIAL_FORMATS),
  tone: z.string(),
  persona: z.string(),
  slides: z.array(slideInputSchema).min(1),
  hook: z.string().optional(),
  mediaAssets: z.array(mediaAssetRefSchema).default([]),
  presenterName: z.string().optional(),
});

const visualApproachSchema = z.enum([
  'VERIFIED_MEDIA',
  'PRESENTER_EXPLAINER',
  'INFOGRAPHIC',
  'ABSTRACT_CONCEPT',
  'EDITORIAL_TEXT',
]);

const slideArtDirectionSchema = z.object({
  slideIndex: z.number().int().positive(),
  visualApproach: visualApproachSchema,
  shotType: z.string().min(1),
  subject: z.string().min(1),
  expression: z.string().optional(),
  background: z.string().min(1),
  referenceImageRequired: z.boolean(),
  referenceImageHint: z.string().optional(),
  imagePrompt: z.string().min(1),
});

export const artDirectorLlmOutputSchema = z.object({
  slideArtDirections: z.array(slideArtDirectionSchema).min(1),
  editorialNotes: z.string().optional(),
  confidence: z.number().min(0).max(1),
});

export const artDirectorOutputSchema = artDirectorLlmOutputSchema;

export type ArtDirectorInput = z.infer<typeof artDirectorInputSchema>;
export type ArtDirectorOutput = z.infer<typeof artDirectorOutputSchema>;

export function assertNoImageGeneration(output: ArtDirectorOutput): void {
  for (const slide of output.slideArtDirections) {
    if (/generate\s+(the\s+)?image|create\s+(the\s+)?image|render\s+now/i.test(slide.imagePrompt)) {
      throw new Error('Art director must output prompts only, not generation commands');
    }
  }
}
