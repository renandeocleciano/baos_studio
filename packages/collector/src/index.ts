export type { Collector, CollectorContext } from './collectors/collector.interface';
export {
  createCollector,
  listCollectorSources,
  type CreateCollectorOptions,
  type SupportedCollectorSource,
} from './collectors/collector-registry';
export { Formula1Collector } from './collectors/formula1/formula1.collector';
export {
  buildFormula1NewsListUrl,
  FORMULA1_DEFAULTS,
  FORMULA1_SOURCE,
  type Formula1CollectorConfig,
} from './collectors/formula1/formula1.config';
export {
  buildFormula1PageSequence,
  FORMULA1_PAGINATION_DEFAULTS,
  resolveFormula1Pagination,
  type Formula1PaginationOptions,
  type ResolvedFormula1Pagination,
} from './collectors/formula1/formula1-pagination';
export { extractFormula1ArticleUrls } from './collectors/formula1/extract-article-urls';
export {
  HtmlCollector,
  type HtmlFetchRequest,
  type HtmlFetchResult,
} from './connectors/html-collector';
export {
  ApiCollector,
  type ApiFetchRequest,
  type ApiFetchResult,
} from './connectors/api-collector';
export { FIA_SOURCE } from './collectors/fia';
export { MOTOGP_SOURCE } from './collectors/motogp';
export { MOTORSPORT_SOURCE } from './collectors/motorsport';
export { THERACE_SOURCE } from './collectors/therace';
