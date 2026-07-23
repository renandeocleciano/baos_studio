import type { AgentDefinition } from '@baos/agent-runtime';
import { composeSlidePrompts } from '@baos/creative-engine';
import {
  promptComposerInputSchema,
  promptComposerOutputSchema,
  type PromptComposerInput,
  type PromptComposerOutput,
} from './schema';

export const CREATIVE_PROMPT_COMPOSER_AGENT_ID = 'creative.prompt-composer.v1';

export function createPromptComposerAgent(): AgentDefinition<PromptComposerInput, PromptComposerOutput> {
  return {
    id: CREATIVE_PROMPT_COMPOSER_AGENT_ID,
    name: 'Creative Prompt Composer',
    version: '1.0.0',
    capability: 'media',
    description: 'Builds provider prompts for partial visual generation only.',
    implementation: 'heuristic',
    inputSchema: promptComposerInputSchema,
    outputSchema: promptComposerOutputSchema,
    metadata: { tags: ['creative', 'prompt-composer'] },
    execute: async (input) => ({
      editorialPackageId: input.editorialPackageId,
      prompts: composeSlidePrompts({
        compositions: input.compositions as never,
        selectedAssets: input.selectedAssets,
        presenterDataset: input.presenterDataset as never,
        storageRoot: input.storageRoot,
      }),
    }),
  };
}
