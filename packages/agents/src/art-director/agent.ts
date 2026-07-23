import type { AgentDefinition } from '@baos/agent-runtime';
import {
  completeJson,
  estimateLlmCostUsd,
  parseJsonResponse,
  type LlmProvider,
} from '@baos/llm-gateway';
import { buildArtDirectorSystemPrompt, buildArtDirectorUserPrompt } from './prompt';
import {
  artDirectorInputSchema,
  artDirectorLlmOutputSchema,
  artDirectorOutputSchema,
  assertNoImageGeneration,
  type ArtDirectorInput,
  type ArtDirectorOutput,
} from './schema';
import { enforceArtDirectionGrounding } from '../shared/fact-grounding';

export const ART_DIRECTOR_AGENT_ID = 'art.director.v1';

export interface ArtDirectorConfig {
  promptVersion: string;
  llmModel: string;
  llmProvider: LlmProvider;
  onArtifact?: (artifact: {
    artifactType: 'prompt' | 'response' | 'json' | 'tokens' | 'cost' | 'log';
    label?: string;
    content?: unknown;
    textContent?: string;
    metadata?: Record<string, unknown>;
  }) => Promise<void>;
}

export function createArtDirectorAgent(
  config: ArtDirectorConfig,
): AgentDefinition<ArtDirectorInput, ArtDirectorOutput> {
  return {
    id: ART_DIRECTOR_AGENT_ID,
    name: 'Art Director Agent',
    version: '1.1.0',
    capability: 'art',
    description: 'Produces per-slide visual direction and image prompts — no image generation.',
    implementation: 'llm',
    inputSchema: artDirectorInputSchema,
    outputSchema: artDirectorOutputSchema,
    metadata: { tags: ['art', 'director', 'llm'] },
    execute: async (input) => executeArtDirector(input, config),
  };
}

async function executeArtDirector(
  input: ArtDirectorInput,
  config: ArtDirectorConfig,
): Promise<ArtDirectorOutput> {
  const systemPrompt = buildArtDirectorSystemPrompt(config.promptVersion);
  const userPrompt = buildArtDirectorUserPrompt({
    editorialTitle: input.editorialTitle,
    format: input.format,
    tone: input.tone,
    persona: input.persona,
    hook: input.hook,
    slidesJson: JSON.stringify(input.slides, null, 2),
    mediaAssetsJson: JSON.stringify(input.mediaAssets, null, 2),
    presenterName: input.presenterName,
  });

  await config.onArtifact?.({ artifactType: 'prompt', label: 'art-director-system', textContent: systemPrompt });
  await config.onArtifact?.({ artifactType: 'prompt', label: 'art-director-user', textContent: userPrompt });

  const llmResponse = await completeJson(config.llmProvider, {
    model: config.llmModel,
    temperature: 0.6,
    maxTokens: 4096,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });

  await config.onArtifact?.({
    artifactType: 'response',
    label: 'art-director-llm',
    textContent: llmResponse.content,
    metadata: { provider: llmResponse.provider, model: llmResponse.model, usage: llmResponse.usage },
  });

  const parsed = artDirectorLlmOutputSchema.parse(parseJsonResponse(llmResponse.content));
  assertNoImageGeneration(parsed);

  if (parsed.slideArtDirections.length !== input.slides.length) {
    throw new Error(
      `Art director produced ${parsed.slideArtDirections.length} directions for ${input.slides.length} slides`,
    );
  }

  const groundedDirections = parsed.slideArtDirections.map((direction) =>
    enforceArtDirectionGrounding(direction, input.mediaAssets, input.presenterName ?? 'Maya'),
  );

  const output: ArtDirectorOutput = {
    ...parsed,
    slideArtDirections: groundedDirections,
  };

  await config.onArtifact?.({ artifactType: 'json', label: 'art-director-output', content: output });
  await config.onArtifact?.({ artifactType: 'tokens', content: llmResponse.usage });
  await config.onArtifact?.({
    artifactType: 'cost',
    content: { estimatedCostUsd: estimateLlmCostUsd(llmResponse.provider, llmResponse.usage ?? {}) },
  });

  return output;
}
