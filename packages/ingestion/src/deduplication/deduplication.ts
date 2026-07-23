export type DuplicateReason = 'source_url' | 'content_hash';

export interface DeduplicationCandidate {
  source: string;
  sourceUrl: string | null;
  contentHash: string;
}

export interface ExistingContentKeys {
  sourceUrls: Set<string>;
  contentHashes: Set<string>;
}

export function createExistingContentKeys(
  items: Array<{ source: string; sourceUrl: string; contentHash: string }>,
): ExistingContentKeys {
  const sourceUrls = new Set<string>();
  const contentHashes = new Set<string>();

  for (const item of items) {
    sourceUrls.add(buildSourceUrlKey(item.source, item.sourceUrl));
    contentHashes.add(item.contentHash);
  }

  return { sourceUrls, contentHashes };
}

export function buildSourceUrlKey(source: string, sourceUrl: string): string {
  return `${source}::${sourceUrl}`;
}

export function findDuplicateReason(
  candidate: DeduplicationCandidate,
  existing: ExistingContentKeys,
): DuplicateReason | null {
  if (candidate.sourceUrl) {
    const sourceUrlKey = buildSourceUrlKey(candidate.source, candidate.sourceUrl);
    if (existing.sourceUrls.has(sourceUrlKey)) {
      return 'source_url';
    }
  }

  if (existing.contentHashes.has(candidate.contentHash)) {
    return 'content_hash';
  }

  return null;
}
