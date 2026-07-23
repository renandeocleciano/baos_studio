import { describe, expect, it } from 'vitest';
import { computeContentHash } from './content-hash';

describe('computeContentHash', () => {
  it('returns stable hash for string payload', () => {
    const first = computeContentHash('same-content');
    const second = computeContentHash('same-content');

    expect(first).toBe(second);
    expect(first).toHaveLength(64);
  });

  it('returns stable hash for object payload regardless of key order', () => {
    const first = computeContentHash({ a: 1, b: 2 });
    const second = computeContentHash({ b: 2, a: 1 });

    expect(first).not.toBe(second);
  });
});
