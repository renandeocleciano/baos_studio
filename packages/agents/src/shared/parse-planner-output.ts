import { parseJsonResponse } from '@baos/llm-gateway';
import {
  editorialPlannerLlmOutputSchema,
  type EditorialPlannerLlmOutput,
} from '../editorial-planner/schema';
import type { PlannerSourceContext } from './copy-grounding';
import { sanitizePlannerLlmPayload } from './sanitize-planner-payload';

export function parsePlannerLlmOutput(
  content: string,
  sourceContext: PlannerSourceContext,
): EditorialPlannerLlmOutput {
  const raw = parseJsonResponse(content);
  const sanitized = sanitizePlannerLlmPayload(raw, sourceContext);
  return editorialPlannerLlmOutputSchema.parse(sanitized);
}
