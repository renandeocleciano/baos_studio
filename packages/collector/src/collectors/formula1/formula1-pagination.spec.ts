import { describe, expect, it } from 'vitest';
import { buildFormula1PageSequence, resolveFormula1Pagination } from './formula1-pagination';

describe('resolveFormula1Pagination', () => {
  it('defaults to a single page', () => {
    expect(resolveFormula1Pagination({})).toEqual({
      startPage: 1,
      endPage: 1,
      delayBetweenPagesMs: 0,
      stopOnEmptyPage: true,
    });
  });

  it('builds an inclusive page range', () => {
    expect(resolveFormula1Pagination({ startPage: 2, endPage: 4 })).toEqual({
      startPage: 2,
      endPage: 4,
      delayBetweenPagesMs: 0,
      stopOnEmptyPage: true,
    });
  });

  it('rejects invalid ranges', () => {
    expect(() => resolveFormula1Pagination({ startPage: 5, endPage: 2 })).toThrow(
      'endPage must be >= startPage',
    );
  });
});

describe('buildFormula1PageSequence', () => {
  it('returns one page by default', () => {
    const pagination = resolveFormula1Pagination({});
    expect(buildFormula1PageSequence(pagination)).toEqual([1]);
  });

  it('returns all pages in range', () => {
    const pagination = resolveFormula1Pagination({ startPage: 1, endPage: 3 });
    expect(buildFormula1PageSequence(pagination)).toEqual([1, 2, 3]);
  });
});
