import { describe, expect, it } from 'vitest';
import { createExistingContentKeys, findDuplicateReason } from './deduplication';

describe('deduplication', () => {
  it('detects duplicate by source and sourceUrl first', () => {
    const existing = createExistingContentKeys([
      {
        source: 'formula1',
        sourceUrl: 'https://example.com/a',
        contentHash: 'hash-a',
      },
    ]);

    expect(
      findDuplicateReason(
        {
          source: 'formula1',
          sourceUrl: 'https://example.com/a',
          contentHash: 'different-hash',
        },
        existing,
      ),
    ).toBe('source_url');
  });

  it('detects duplicate by content hash when sourceUrl is new', () => {
    const existing = createExistingContentKeys([
      {
        source: 'formula1',
        sourceUrl: 'https://example.com/a',
        contentHash: 'hash-a',
      },
    ]);

    expect(
      findDuplicateReason(
        {
          source: 'formula1',
          sourceUrl: 'https://example.com/b',
          contentHash: 'hash-a',
        },
        existing,
      ),
    ).toBe('content_hash');
  });

  it('returns null when item is unique', () => {
    const existing = createExistingContentKeys([
      {
        source: 'formula1',
        sourceUrl: 'https://example.com/a',
        contentHash: 'hash-a',
      },
    ]);

    expect(
      findDuplicateReason(
        {
          source: 'formula1',
          sourceUrl: 'https://example.com/b',
          contentHash: 'hash-b',
        },
        existing,
      ),
    ).toBeNull();
  });
});
