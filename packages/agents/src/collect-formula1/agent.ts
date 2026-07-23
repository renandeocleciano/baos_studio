import { z } from 'zod';
import type { AgentDefinition, AgentRunContext } from '@baos/agent-runtime';
import type { IngestionPipelineResult } from '@baos/ingestion';

export const COLLECT_FORMULA1_AGENT_ID = 'collect.formula1.v1';

export const collectFormula1InputSchema = z.object({
  source: z.literal('formula1').default('formula1'),
  limit: z.number().int().positive().optional(),
  formula1: z
    .object({
      startPage: z.number().int().positive().optional(),
      endPage: z.number().int().positive().optional(),
      pageDelayMs: z.number().int().nonnegative().optional(),
      stopOnEmptyPage: z.boolean().optional(),
    })
    .optional(),
});

export const collectFormula1OutputSchema = z.object({
  source: z.string(),
  fetched: z.number().int().nonnegative(),
  created: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
  failed: z.number().int().nonnegative(),
  mediaDownloaded: z.number().int().nonnegative(),
});

export type CollectFormula1Input = z.infer<typeof collectFormula1InputSchema>;
export type CollectFormula1Output = z.infer<typeof collectFormula1OutputSchema>;

export interface CollectFormula1Ports {
  runPipeline: (
    organizationId: string,
    input: CollectFormula1Input,
  ) => Promise<IngestionPipelineResult>;
}

export function createCollectFormula1Agent(
  ports: CollectFormula1Ports,
): AgentDefinition<CollectFormula1Input, CollectFormula1Output> {
  return {
    id: COLLECT_FORMULA1_AGENT_ID,
    name: 'Formula 1 Collector Agent',
    version: '1.0.0',
    capability: 'collect',
    description: 'Collects and normalizes Formula 1 content from formula1.com.',
    implementation: 'heuristic',
    inputSchema: collectFormula1InputSchema,
    outputSchema: collectFormula1OutputSchema,
    metadata: {
      tags: ['collect', 'formula1', 'heuristic'],
    },
    execute: async (input, context) => executeCollectFormula1(input, context, ports),
  };
}

async function executeCollectFormula1(
  input: CollectFormula1Input,
  context: AgentRunContext,
  ports: CollectFormula1Ports,
): Promise<CollectFormula1Output> {
  const result = await ports.runPipeline(context.organizationId, input);

  return {
    source: result.source,
    fetched: result.fetched,
    created: result.created,
    skipped: result.skipped,
    failed: result.failed,
    mediaDownloaded: result.mediaDownloaded,
  };
}
