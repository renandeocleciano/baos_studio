import type { EditorialSourceInput } from './package-sources';

/** True when URL is a bare homepage or domain root — not an article. */
export function isGenericSourceUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/$/, '');
    if (path === '' || path === '/') return true;

    const hostname = parsed.hostname.replace(/^www\./, '');
    const segments = path.split('/').filter(Boolean);

    if ((hostname === 'formula1.com' || hostname === 'f1.com') && segments.length < 2) {
      return true;
    }

    return false;
  } catch {
    return true;
  }
}

export function resolveArticleSourceUrl(
  url: string | undefined,
  context: {
    primarySourceUrl: string;
    availableSources: EditorialSourceInput[];
  },
): string {
  const candidates = [
    url,
    context.primarySourceUrl,
    ...context.availableSources.map((source) => source.url),
  ].filter((candidate): candidate is string => !!candidate && !isGenericSourceUrl(candidate));

  if (candidates.length === 0) {
    throw new Error('No real article source URL available — generic homepage URLs are not allowed');
  }

  return candidates[0]!;
}

export function filterArticleSources(sources: EditorialSourceInput[]): EditorialSourceInput[] {
  return sources
    .map((source) => ({
      ...source,
      url: source.url && !isGenericSourceUrl(source.url) ? source.url : undefined,
    }))
    .filter((source) => source.url || source.excerpt);
}
