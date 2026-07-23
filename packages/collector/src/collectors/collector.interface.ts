import type { IngestionLogger } from '@baos/ingestion';
import type { RawContent } from '@baos/ingestion';

export interface CollectorContext {
  limit?: number;
  logger: IngestionLogger;
}

export interface Collector {
  readonly source: string;
  collect(context: CollectorContext): Promise<RawContent[]>;
}
