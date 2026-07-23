import type { AgentDefinition, AgentRunContext } from '@baos/agent-runtime';
import {
  completeJson,
  estimateLlmCostUsd,
  type LlmProvider,
} from '@baos/llm-gateway';
import { parsePlannerLlmOutput } from '../shared/parse-planner-output';
import type { EditorialKnowledgeSnapshot } from '../shared/editorial-knowledge-snapshot';
import { serializeKnowledgeForPrompt } from '../shared/editorial-knowledge-snapshot';
import {
  assertPlannerCopyGrounding,
  normalizePlannerOutput,
  type PlannerSourceContext,
} from '../shared/copy-grounding';
import {
  attachStyleMetadata,
  computeCopyScore,
  detectPlannerForbiddenPhrases,
  needsStyleRevision,
} from '../shared/style-guide';
import {
  buildEditorialPlannerSystemPrompt,
  buildEditorialPlannerUserPrompt,
} from './prompt';
import { revisePlannerCopyWithStyleGuide } from './style-revision';
import {
  editorialPlannerInputSchema,
  editorialPlannerOutputSchema,
  finalizePlannerGroundedClaims,
  type EditorialPlannerInput,
  type EditorialPlannerLlmOutput,
  type EditorialPlannerOutput,
} from './schema';

export const EDITORIAL_PLANNER_AGENT_ID = 'editorial.planner.v1';

export interface EditorialPlannerPorts {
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

export interface EditorialPlannerConfig {
  promptVersion: string;
  llmModel: string;
  llmProvider: LlmProvider;
}

export function createEditorialPlannerAgent(
  ports: EditorialPlannerPorts,
  config: EditorialPlannerConfig,
): AgentDefinition<EditorialPlannerInput, EditorialPlannerOutput> {
  return {
    id: EDITORIAL_PLANNER_AGENT_ID,
    name: 'Content Planner Agent',
    version: '2.3.0',
    capability: 'editorial',
    description:
      'Transforms an Editorial Decision into Box Aberto copy with style guide, evidence, and revision.',
    implementation: 'llm',
    inputSchema: editorialPlannerInputSchema,
    outputSchema: editorialPlannerOutputSchema,
    metadata: { tags: ['editorial', 'planner', 'llm'] },
    execute: async (input, context) =>
      executeEditorialPlanner(input, context, ports, config),
  };
}

function completePlannerOutput(
  working: EditorialPlannerLlmOutput,
  sourceContext: PlannerSourceContext,
  styleGuide: EditorialPlannerInput['styleGuide'],
  styleRevisionApplied: boolean,
): EditorialPlannerOutput {
  assertPlannerCopyGrounding(working, sourceContext, styleGuide);
  return attachStyleMetadata(working, styleGuide, styleRevisionApplied);
}

async function executeEditorialPlanner(
  input: EditorialPlannerInput,
  context: AgentRunContext,
  ports: EditorialPlannerPorts,
  config: EditorialPlannerConfig,
): Promise<EditorialPlannerOutput> {
  const knowledge = await ports.findEditorialKnowledge(
    input.editorialKnowledgeId,
    context.organizationId,
  );

  if (!knowledge) {
    throw new Error(`EditorialKnowledge not found or not completed: ${input.editorialKnowledgeId}`);
  }

  const systemPrompt = buildEditorialPlannerSystemPrompt(config.promptVersion, input.styleGuide);
  const userPrompt = buildEditorialPlannerUserPrompt({
    knowledgeJson: serializeKnowledgeForPrompt(knowledge),
    editorialDecisionJson: JSON.stringify(input.editorialDecision, null, 2),
    sourceContextJson: JSON.stringify(input.sourceContext, null, 2),
  });

  await ports.onArtifact?.({ artifactType: 'prompt', label: 'editorial-planner-system', textContent: systemPrompt });
  await ports.onArtifact?.({ artifactType: 'prompt', label: 'editorial-planner-user', textContent: userPrompt });

  const llmResponse = await completeJson(config.llmProvider, {
    model: config.llmModel,
    temperature: 0.55,
    maxTokens: 8192,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });

  await ports.onArtifact?.({
    artifactType: 'response',
    label: 'editorial-planner-llm',
    textContent: llmResponse.content,
    metadata: { provider: llmResponse.provider, model: llmResponse.model, usage: llmResponse.usage },
  });

  let output: EditorialPlannerOutput | undefined;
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
                    content: `${userPrompt}\n\nIMPORTANT: Follow the Box Aberto style guide strictly. Short lines. No forbidden phrases. CTA must be a discussion question. Return valid JSON only.`,
                  },
                ],
              })
            ).content;

      if (attempt === 1) {
        await ports.onArtifact?.({
          artifactType: 'response',
          label: 'editorial-planner-llm-retry',
          textContent: content,
        });
      }

      const parsedRaw = parsePlannerLlmOutput(content, input.sourceContext);
      let working = finalizePlannerGroundedClaims(parsedRaw);
      if (working.slides.length !== working.slideCount) {
        working.slideCount = working.slides.length;
      }
      working = normalizePlannerOutput(working, input.sourceContext);
      assertPlannerCopyGrounding(working, input.sourceContext);

      let styleRevisionApplied = false;
      if (needsStyleRevision(working, input.styleGuide)) {
        const forbiddenPhrases = detectPlannerForbiddenPhrases(working, input.styleGuide);
        const copyScore = computeCopyScore(working, input.styleGuide);

        working = await revisePlannerCopyWithStyleGuide({
          output: working,
          guide: input.styleGuide,
          sourceContext: input.sourceContext,
          llmProvider: config.llmProvider,
          llmModel: config.llmModel,
          forbiddenPhrases,
          copyScore,
          onArtifact: ports.onArtifact,
        });
        styleRevisionApplied = true;
      }

      output = completePlannerOutput(
        working,
        input.sourceContext,
        input.styleGuide,
        styleRevisionApplied,
      );
      lastError = undefined;
      break;
    } catch (error) {
      lastError = error;
      if (attempt === 1) {
        throw error;
      }
    }
  }

  if (!output) {
    throw lastError ?? new Error('Editorial Planner failed to produce valid grounded copy');
  }

  await ports.onArtifact?.({ artifactType: 'json', label: 'editorial-planner-output', content: output });
  await ports.onArtifact?.({ artifactType: 'tokens', content: llmResponse.usage });
  await ports.onArtifact?.({
    artifactType: 'cost',
    content: { estimatedCostUsd: estimateLlmCostUsd(llmResponse.provider, llmResponse.usage ?? {}) },
  });

  return output;
}
