import type { AgentDefinition } from '@baos/agent-runtime';
import { planSlideCompositions } from '@baos/creative-engine';
import {
  compositionPlannerInputSchema,
  compositionPlannerOutputSchema,
  type CompositionPlannerInput,
  type CompositionPlannerOutput,
} from './schema';

export const CREATIVE_COMPOSITION_PLANNER_AGENT_ID = 'creative.composition-planner.v1';

export function createCompositionPlannerAgent(): AgentDefinition<
  CompositionPlannerInput,
  CompositionPlannerOutput
> {
  return {
    id: CREATIVE_COMPOSITION_PLANNER_AGENT_ID,
    name: 'Creative Composition Planner',
    version: '1.1.0',
    capability: 'media',
    description: 'Plans slide layout and generation strategy without asking AI to typeset text.',
    implementation: 'heuristic',
    inputSchema: compositionPlannerInputSchema,
    outputSchema: compositionPlannerOutputSchema,
    metadata: { tags: ['creative', 'composition-planner'] },
    execute: async (input) => ({
      editorialPackageId: input.editorialPackageId,
      compositions: planSlideCompositions({
        slideArtDirections: input.slideArtDirections,
        script: input.script,
        selectedAssets: input.selectedAssets,
        presenterDataset: input.presenterDataset,
        brandSystem: input.brandSystem,
        layoutBlueprints: input.layoutBlueprints,
      }),
    }),
  };
}
