export interface Formula1PaginationOptions {
  startPage?: number;
  endPage?: number;
  delayBetweenPagesMs?: number;
  stopOnEmptyPage?: boolean;
}

export const FORMULA1_PAGINATION_DEFAULTS = {
  startPage: 1,
  endPage: 1,
  delayBetweenPagesMs: 0,
  stopOnEmptyPage: true,
} as const;

export interface ResolvedFormula1Pagination {
  startPage: number;
  endPage: number;
  delayBetweenPagesMs: number;
  stopOnEmptyPage: boolean;
}

export function resolveFormula1Pagination(
  options: Formula1PaginationOptions = {},
): ResolvedFormula1Pagination {
  const startPage = options.startPage ?? FORMULA1_PAGINATION_DEFAULTS.startPage;
  const endPage = options.endPage ?? startPage;

  if (!Number.isInteger(startPage) || startPage < 1) {
    throw new Error(`Formula1 startPage must be a positive integer, got ${startPage}`);
  }

  if (!Number.isInteger(endPage) || endPage < startPage) {
    throw new Error(`Formula1 endPage must be >= startPage (${startPage}), got ${endPage}`);
  }

  const delayBetweenPagesMs =
    options.delayBetweenPagesMs ?? FORMULA1_PAGINATION_DEFAULTS.delayBetweenPagesMs;

  if (delayBetweenPagesMs < 0) {
    throw new Error(`Formula1 delayBetweenPagesMs must be >= 0, got ${delayBetweenPagesMs}`);
  }

  return {
    startPage,
    endPage,
    delayBetweenPagesMs,
    stopOnEmptyPage: options.stopOnEmptyPage ?? FORMULA1_PAGINATION_DEFAULTS.stopOnEmptyPage,
  };
}

export function buildFormula1PageSequence(pagination: ResolvedFormula1Pagination): number[] {
  const pages: number[] = [];

  for (let page = pagination.startPage; page <= pagination.endPage; page++) {
    pages.push(page);
  }

  return pages;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
