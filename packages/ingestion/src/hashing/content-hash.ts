import { createHash } from 'node:crypto';

export function computeContentHash(value: string | Record<string, unknown>): string {
  const serialized = typeof value === 'string' ? value : JSON.stringify(value);
  return createHash('sha256').update(serialized).digest('hex');
}

export function computeContentItemContentHash(item: {
  title: string;
  body: string;
  sourceUrl: string;
}): string {
  return computeContentHash({
    title: item.title,
    body: item.body,
    sourceUrl: item.sourceUrl,
  });
}

/** @deprecated Use computeContentItemContentHash */
export const computeNewsItemContentHash = computeContentItemContentHash;
