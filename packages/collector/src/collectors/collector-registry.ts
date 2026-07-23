import type { Collector } from './collector.interface';
import { Formula1Collector } from './formula1/formula1.collector';
import type { Formula1CollectorConfig } from './formula1/formula1.config';

export type SupportedCollectorSource = 'formula1';

export interface CreateCollectorOptions {
  source: SupportedCollectorSource;
  formula1?: Formula1CollectorConfig;
}

export function createCollector(options: CreateCollectorOptions): Collector {
  switch (options.source) {
    case 'formula1':
      return new Formula1Collector(options.formula1 ?? {});
    default:
      throw new Error(`Unsupported collector source: ${options.source as string}`);
  }
}

export function listCollectorSources(): SupportedCollectorSource[] {
  return ['formula1'];
}
