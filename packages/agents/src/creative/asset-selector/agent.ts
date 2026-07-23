import type { AgentDefinition } from '@baos/agent-runtime';
import { selectSlideAssets } from '@baos/creative-engine';
import {
  assetSelectorInputSchema,
  assetSelectorOutputSchema,
  type AssetSelectorInput,
  type AssetSelectorOutput,
} from './schema';

export const CREATIVE_ASSET_SELECTOR_AGENT_ID = 'creative.asset-selector.v1';

export function createAssetSelectorAgent(): AgentDefinition<AssetSelectorInput, AssetSelectorOutput> {
  return {
    id: CREATIVE_ASSET_SELECTOR_AGENT_ID,
    name: 'Creative Asset Selector',
    version: '1.0.0',
    capability: 'media',
    description: 'Selects the best source media assets for each slide.',
    implementation: 'heuristic',
    inputSchema: assetSelectorInputSchema,
    outputSchema: assetSelectorOutputSchema,
    metadata: { tags: ['creative', 'asset-selector'] },
    execute: async (input) => ({
      editorialPackageId: input.editorialPackageId,
      selectedAssets: selectSlideAssets({
        slideArtDirections: input.slideArtDirections,
        script: input.script,
        mediaAssets: input.mediaAssets,
      }),
    }),
  };
}
