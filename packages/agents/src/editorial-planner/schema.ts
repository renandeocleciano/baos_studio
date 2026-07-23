import { z } from 'zod';
import { editorialDecisionSchema, storyStructureSchema } from '../shared/editorial-decision.schema';
import { groundedClaimSchema } from '../shared/grounded-claim.schema';
import { editorialStyleGuideSchema } from '../shared/editorial-style-guide.schema';

const slideEvidenceLevelSchema = z.enum(['EXPLICIT', 'INFERRED', 'CONCEPTUAL']);

const groundedClaimUsedSchema = groundedClaimSchema.extend({
  supportLevel: z.enum(['EXPLICIT', 'INFERRED']),
});

function stripConceptualClaims(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  return value.filter((entry) => {
    if (!entry || typeof entry !== 'object') return false;
    const claim = (entry as { claim?: unknown }).claim;
    const sourceReference = (entry as { sourceReference?: unknown }).sourceReference;
    const supportLevel = (entry as { supportLevel?: string }).supportLevel;
    if (supportLevel === 'CONCEPTUAL' || supportLevel === 'UNSUPPORTED') return false;
    if (typeof claim === 'string' && claim.trim().length === 0) return false;
    if (typeof sourceReference === 'string' && sourceReference.trim().length === 0) {
      return false;
    }
    return true;
  });
}

function deriveGroundedClaimsUsedFromSlides(
  slides: Array<{
    claim: string;
    evidenceText: string;
    supportLevel: 'EXPLICIT' | 'INFERRED' | 'CONCEPTUAL';
  }>,
): Array<{
  claim: string;
  sourceType: 'FACT';
  sourceReference: string;
  confidence: number;
  supportLevel: 'EXPLICIT' | 'INFERRED';
}> {
  return slides
    .filter(
      (slide): slide is typeof slide & { supportLevel: 'EXPLICIT' | 'INFERRED' } =>
        slide.supportLevel === 'EXPLICIT' || slide.supportLevel === 'INFERRED',
    )
    .map((slide) => ({
      claim: slide.claim,
      sourceType: 'FACT' as const,
      sourceReference: slide.evidenceText,
      confidence: slide.supportLevel === 'EXPLICIT' ? 0.9 : 0.65,
      supportLevel: slide.supportLevel,
    }));
}

const sourceContextSchema = z.object({
  primarySourceUrl: z.string().url(),
  primarySourceLabel: z.string().min(1),
  availableSources: z
    .array(
      z.object({
        label: z.string(),
        url: z.string().optional(),
        excerpt: z.string().optional(),
      }),
    )
    .min(1),
});

export const editorialPlannerInputSchema = z.object({
  editorialKnowledgeId: z.string().uuid(),
  editorialDecision: editorialDecisionSchema,
  sourceContext: sourceContextSchema,
  styleGuide: editorialStyleGuideSchema,
});

const slideSchema = z.object({
  index: z.number().int().positive(),
  title: z.string().optional(),
  body: z.string().min(1),
  role: z
    .enum(['opening', 'conflict', 'development', 'revelation', 'conclusion'])
    .optional(),
  notes: z.string().optional(),
  sourceRefs: z.array(z.string().min(1)).optional(),
  groundedClaimRefs: z.array(z.string().min(1)).optional(),
  primarySupportLevel: slideEvidenceLevelSchema.optional(),
  evidenceLevel: slideEvidenceLevelSchema,
  claim: z.string().min(1),
  evidenceText: z.string().min(1),
  sourceUrl: z.string().url(),
  sourceLabel: z.string().min(1),
  supportLevel: slideEvidenceLevelSchema,
});

const sourceSchema = z.object({
  label: z.string(),
  url: z.string().optional(),
  excerpt: z.string().optional(),
});

export const editorialPlannerLlmOutputSchema = z.object({
  editorialTitle: z.string().min(1),
  titleSupportLevel: z.enum(['EXPLICIT', 'INFERRED']),
  summary: z.string().min(1),
  objective: z.string().min(1),
  narrative: z.string().min(1),
  storyStructure: storyStructureSchema,
  hook: z.string().min(1),
  hookSupportLevel: z.enum(['EXPLICIT', 'INFERRED']),
  hookReasoning: z.string().min(1),
  whyNow: z.string().min(1),
  conflict: z.string().min(1),
  revelation: z.string().min(1),
  keyLearning: z.string().min(1),
  slideCount: z.number().int().min(3).max(12),
  slides: z.array(slideSchema).min(3),
  cta: z.string().min(1),
  sources: z.array(sourceSchema).min(1),
  groundedClaimsUsed: z.preprocess(
    stripConceptualClaims,
    z.array(groundedClaimUsedSchema),
  ),
  editorialNotes: z.string().optional(),
  confidence: z.number().min(0).max(1),
});

export const editorialPlannerOutputSchema = editorialPlannerLlmOutputSchema.extend({
  styleGuideVersion: z.string(),
  forbiddenPhrasesDetected: z.array(z.string()),
  styleRevisionApplied: z.boolean(),
  copyScore: z.number().min(0).max(1),
});

export type EditorialPlannerInput = z.infer<typeof editorialPlannerInputSchema>;
export type EditorialPlannerLlmOutput = z.infer<typeof editorialPlannerLlmOutputSchema>;
export type EditorialPlannerOutput = z.infer<typeof editorialPlannerOutputSchema>;

/** Ensures groundedClaimsUsed lists only factual EXPLICIT/INFERRED claims. */
export function finalizePlannerGroundedClaims(
  output: EditorialPlannerLlmOutput,
): EditorialPlannerLlmOutput {
  const factual =
    output.groundedClaimsUsed.length > 0
      ? output.groundedClaimsUsed
      : deriveGroundedClaimsUsedFromSlides(output.slides);

  if (factual.length === 0) {
    throw new Error(
      'groundedClaimsUsed must include at least one EXPLICIT or INFERRED claim',
    );
  }

  return {
    ...output,
    groundedClaimsUsed: factual,
  };
}
