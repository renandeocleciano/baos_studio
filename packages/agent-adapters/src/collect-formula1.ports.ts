import type { CollectFormula1Ports } from '@baos/agents';
import type { IngestionPipeline } from '@baos/ingestion';

export interface CollectPipelineFactory {
  createPipeline(organizationId: string): IngestionPipeline;
}

export function createCollectFormula1Ports(
  factory: CollectPipelineFactory,
): CollectFormula1Ports {
  return {
    runPipeline: async (organizationId, input) => {
      const pipeline = factory.createPipeline(organizationId);
      return pipeline.run(organizationId, { limit: input.limit });
    },
  };
}
