import { z } from 'zod';
import {
  editorialDecisionSchema,
  assertValidEditorialDecision,
} from '../shared/editorial-decision.schema';

export const editorialDirectorInputSchema = z.object({
  editorialKnowledgeId: z.string().uuid(),
  personaHint: z.string().optional(),
  toneHint: z.string().optional(),
});

export const editorialDirectorLlmOutputSchema = editorialDecisionSchema;

export const editorialDirectorOutputSchema = editorialDirectorLlmOutputSchema;

export type EditorialDirectorInput = z.infer<typeof editorialDirectorInputSchema>;
export type EditorialDirectorOutput = z.infer<typeof editorialDirectorOutputSchema>;
export type EditorialDirectorLlmOutput = z.infer<typeof editorialDirectorLlmOutputSchema>;

export { assertValidEditorialDecision, normalizeEditorialDecision } from '../shared/editorial-decision.schema';
export { assertFactGroundedDecision } from '../shared/fact-grounding';
