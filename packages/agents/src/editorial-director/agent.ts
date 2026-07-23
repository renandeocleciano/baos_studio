import type { AgentDefinition, AgentRunContext } from '@baos/agent-runtime';
import {
  completeJson,
  estimateLlmCostUsd,
  parseJsonResponse,
  type LlmProvider,
} from '@baos/llm-gateway';
import type { EditorialKnowledgeSnapshot } from '../shared/editorial-knowledge-snapshot';
import { serializeKnowledgeForPrompt } from '../shared/editorial-knowledge-snapshot';
import {
  buildEditorialDirectorSystemPrompt,
  buildEditorialDirectorUserPrompt,
} from './prompt';
import {
  assertValidEditorialDecision,
  editorialDirectorInputSchema,
  editorialDirectorLlmOutputSchema,
  editorialDirectorOutputSchema,
  normalizeEditorialDecision,
  type EditorialDirectorInput,
  type EditorialDirectorOutput,
} from './schema';
import { assertFactGroundedDecision } from '../shared/fact-grounding';

export const EDITORIAL_DIRECTOR_AGENT_ID = 'editorial.director.v1';

export interface EditorialDirectorPorts {
  findEditorialKnowledge: (
    id: string,
    organizationId: string,
  ) => Promise<EditorialKnowledgeSnapshot | null>;
  onArtifact?: (artifact: {
    artifactType: 'prompt' | 'response' | 'json' | 'tokens' | 'cost' | 'log';
    label?: string;
    content?: unknown;
    textContent?: string;
    metadata?: Record<string, unknown>;
  }) => Promise<void>;
}

export interface EditorialDirectorConfig {
  promptVersion: string;
  llmModel: string;
  llmProvider: LlmProvider;
}

export function createEditorialDirectorAgent(
  ports: EditorialDirectorPorts,
  config: EditorialDirectorConfig,
): AgentDefinition<EditorialDirectorInput, EditorialDirectorOutput> {
  return {
    id: EDITORIAL_DIRECTOR_AGENT_ID,
    name: 'Editorial Director Agent',
    version: '2.1.0',
    capability: 'editorial',
    description:
      'Acts as Editor-in-Chief: evaluates editorial angles and produces an Editorial Decision.',
    implementation: 'llm',
    inputSchema: editorialDirectorInputSchema,
    outputSchema: editorialDirectorOutputSchema,
    metadata: { tags: ['editorial', 'director', 'llm'] },
    execute: async (input, context) =>
      executeEditorialDirector(input, context, ports, config),
  };
}

async function executeEditorialDirector(
  input: EditorialDirectorInput,
  context: AgentRunContext,
  ports: EditorialDirectorPorts,
  config: EditorialDirectorConfig,
): Promise<EditorialDirectorOutput> {
  const knowledge = await ports.findEditorialKnowledge(
    input.editorialKnowledgeId,
    context.organizationId,
  );

  if (!knowledge) {
    throw new Error(`EditorialKnowledge not found or not completed: ${input.editorialKnowledgeId}`);
  }

  const systemPrompt = buildEditorialDirectorSystemPrompt(config.promptVersion);
  const userPrompt = buildEditorialDirectorUserPrompt({
    knowledgeJson: serializeKnowledgeForPrompt(knowledge),
    personaHint: input.personaHint,
    toneHint: input.toneHint,
  });

  await ports.onArtifact?.({
    artifactType: 'prompt',
    label: 'editorial-director-system',
    textContent: systemPrompt,
  });
  await ports.onArtifact?.({
    artifactType: 'prompt',
    label: 'editorial-director-user',
    textContent: userPrompt,
  });

  const llmResponse = await completeJson(config.llmProvider, {
    model: config.llmModel,
    temperature: 0.5,
    maxTokens: 8192,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });

  await ports.onArtifact?.({
    artifactType: 'response',
    label: 'editorial-director-llm',
    textContent: llmResponse.content,
    metadata: { provider: llmResponse.provider, model: llmResponse.model, usage: llmResponse.usage },
  });

  let parsed: EditorialDirectorOutput | undefined;
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const content =
        attempt === 0
          ? llmResponse.content
          : (
              await completeJson(config.llmProvider, {
                model: config.llmModel,
                temperature: 0.35,
                maxTokens: 8192,
                messages: [
                  { role: 'system', content: systemPrompt },
                  {
                    role: 'user',
                    content: `${userPrompt}\n\nIMPORTANT: Return valid JSON only. Mark exactly ONE alternativeAngles item with "selected": true (boolean). Its "angle" must exactly equal selectedAngle.`,
                  },
                ],
              })
            ).content;

      if (attempt === 1) {
        await ports.onArtifact?.({
          artifactType: 'response',
          label: 'editorial-director-llm-retry',
          textContent: content,
        });
      }

      const parsedRaw = editorialDirectorLlmOutputSchema.parse(parseJsonResponse(content));
      parsed = normalizeEditorialDecision(parsedRaw);
      assertValidEditorialDecision(parsed);
      assertFactGroundedDecision(parsed);
      lastError = undefined;
      break;
    } catch (error) {
      lastError = error;
      if (attempt === 1) {
        throw error;
      }
    }
  }

  if (!parsed) {
    throw lastError ?? new Error('Editorial Director failed to produce a valid decision');
  }

  await ports.onArtifact?.({
    artifactType: 'json',
    label: 'editorial-director-output',
    content: parsed,
  });
  await ports.onArtifact?.({
    artifactType: 'tokens',
    content: llmResponse.usage,
  });
  await ports.onArtifact?.({
    artifactType: 'cost',
    content: { estimatedCostUsd: estimateLlmCostUsd(llmResponse.provider, llmResponse.usage ?? {}) },
  });

  return parsed;
}
