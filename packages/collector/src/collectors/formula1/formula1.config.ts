import type { Formula1PaginationOptions } from './formula1-pagination';

export const FORMULA1_SOURCE = 'formula1';

export interface Formula1CollectorConfig {
  locale?: string;
  defaultLimit?: number;
  pagination?: Formula1PaginationOptions;
}

export const FORMULA1_DEFAULTS = {
  locale: 'en',
  defaultLimit: 10,
  newsListUrlTemplate: 'https://www.formula1.com/{locale}/latest?page={page}',
} as const;

export function buildFormula1NewsListUrl(locale: string, page: number): string {
  return FORMULA1_DEFAULTS.newsListUrlTemplate
    .replace('{locale}', locale)
    .replace('{page}', String(page));
}
