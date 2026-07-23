import type { EditorialKnowledgeSnapshot } from './editorial-knowledge-snapshot';
import { isGenericSourceUrl } from './source-discipline';

export interface EditorialSourceInput {
  label: string;
  url?: string;
  excerpt?: string;
}

export interface PackageSourceContext {
  contentItem?: {
    source: string;
    sourceUrl: string;
    title: string;
  } | null;
  knowledge: Pick<EditorialKnowledgeSnapshot, 'references' | 'citations' | 'translatedTitle'>;
}

function asRecordArray(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null);
}

function sourceKey(source: EditorialSourceInput): string {
  return `${source.label.trim().toLowerCase()}|${(source.url ?? '').trim().toLowerCase()}`;
}

/** Builds baseline sources from ContentItem and EditorialKnowledge — never empty when context exists. */
export function buildPackageSources(context: PackageSourceContext): EditorialSourceInput[] {
  const sources: EditorialSourceInput[] = [];
  const seen = new Set<string>();

  const push = (source: EditorialSourceInput): void => {
    const key = sourceKey(source);
    if (seen.has(key) || !source.label.trim()) return;
    seen.add(key);
    sources.push(source);
  };

  if (context.contentItem?.sourceUrl && !isGenericSourceUrl(context.contentItem.sourceUrl)) {
    push({
      label: context.contentItem.source || 'Fonte original',
      url: context.contentItem.sourceUrl,
      excerpt: context.contentItem.title,
    });
  }

  for (const ref of asRecordArray(context.knowledge.references)) {
    const label =
      (typeof ref.title === 'string' && ref.title) ||
      (typeof ref.name === 'string' && ref.name) ||
      (typeof ref.label === 'string' && ref.label) ||
      (typeof ref.url === 'string' && ref.url) ||
      'Referência';
    const url = typeof ref.url === 'string' ? ref.url : undefined;
    if (url && isGenericSourceUrl(url)) continue;
    push({
      label,
      url,
      excerpt: typeof ref.excerpt === 'string' ? ref.excerpt : undefined,
    });
  }

  for (const citation of asRecordArray(context.knowledge.citations)) {
    const label =
      (typeof citation.title === 'string' && citation.title) ||
      (typeof citation.source === 'string' && citation.source) ||
      (typeof citation.url === 'string' && citation.url) ||
      'Citação';
    const url = typeof citation.url === 'string' ? citation.url : undefined;
    if (url && isGenericSourceUrl(url)) continue;
    push({
      label,
      url,
      excerpt: typeof citation.text === 'string' ? citation.text : undefined,
    });
  }

  if (sources.length === 0 && context.knowledge.translatedTitle) {
    push({
      label: 'EditorialKnowledge',
      excerpt: context.knowledge.translatedTitle,
    });
  }

  return sources;
}

export function mergePackageSources(
  plannerSources: EditorialSourceInput[],
  baselineSources: EditorialSourceInput[],
): EditorialSourceInput[] {
  const merged: EditorialSourceInput[] = [];
  const seen = new Set<string>();

  for (const source of [...plannerSources, ...baselineSources]) {
    if (source.url && isGenericSourceUrl(source.url)) continue;
    const key = sourceKey(source);
    if (seen.has(key) || !source.label.trim()) continue;
    seen.add(key);
    merged.push(source);
  }

  return merged;
}
