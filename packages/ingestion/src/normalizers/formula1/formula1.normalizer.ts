import * as cheerio from 'cheerio';
import { computeContentItemContentHash } from '../../hashing/content-hash';
import type { ContentMedia, ContentItem, ContentReference } from '../../types/content-item';
import type { RawContent } from '../../types/raw-content';
import type { Normalizer } from '../normalizer.interface';

export const FORMULA1_SOURCE = 'formula1';

export class Formula1Normalizer implements Normalizer {
  readonly source = FORMULA1_SOURCE;

  normalize(rawContent: RawContent): ContentItem {
    if (rawContent.mimeType !== 'html' || typeof rawContent.payload !== 'string') {
      throw new Error('Formula1 normalizer expects HTML RawContent payload');
    }

    const $ = cheerio.load(rawContent.payload);
    const title =
      decodeHtml($('meta[property="og:title"]').attr('content') ?? $('h1').first().text().trim()) ??
      'Untitled';
    const summary = decodeHtml(
      $('meta[name="description"]').attr('content') ??
        $('meta[property="og:description"]').attr('content') ??
        undefined,
    );
    const body = extractArticleBody($, summary, title);
    const sourceUrl =
      rawContent.sourceUrl ??
      $('meta[property="og:url"]').attr('content') ??
      $('link[rel="canonical"]').attr('href') ??
      '';
    const publishedAt =
      $('meta[property="article:published_time"]').attr('content') ??
      $('time[datetime]').first().attr('datetime') ??
      rawContent.fetchedAt.toISOString();

    const images = this.extractRelevantImages($, sourceUrl);
    const references = this.extractLinksFromHtml($, sourceUrl);

    const item: Omit<ContentItem, 'contentHash'> = {
      source: FORMULA1_SOURCE,
      sourceUrl,
      contentType: 'ARTICLE',
      title,
      summary,
      body,
      publishedAt: new Date(publishedAt),
      language: $('html').attr('lang') ?? 'en',
      author:
        $('meta[name="author"]').attr('content') ??
        $('meta[property="article:author"]').attr('content') ??
        'Formula 1',
      images,
      videos: [],
      tags: [],
      entities: [],
      references,
      metadata: {
        category: $('meta[property="article:section"]').attr('content'),
        section: $('meta[property="article:section"]').attr('content'),
        language: $('html').attr('lang') ?? 'en',
        fetchedAt: rawContent.fetchedAt.toISOString(),
      },
    };

    return { ...item, contentHash: computeContentItemContentHash(item) };
  }

  private extractRelevantImages($: cheerio.CheerioAPI, sourceUrl: string): ContentMedia[] {
    const images: ContentMedia[] = [];
    const seen = new Set<string>();
    let position = 0;

    const addImage = (url: string | undefined, alt?: string, width?: number, height?: number) => {
      if (!url || seen.has(url) || !isRelevantFormula1Image(url)) {
        return;
      }

      seen.add(url);
      images.push({
        url: new URL(url, sourceUrl).toString(),
        alt,
        width,
        height,
        position: position++,
      });
    };

    addImage(
      $('meta[property="og:image"]').attr('content'),
      $('meta[property="og:title"]').attr('content'),
    );
    addImage(
      $('meta[name="twitter:image"]').attr('content'),
      $('meta[name="twitter:title"]').attr('content'),
    );

    $('article img, main img').each((_, element) => {
      const url = $(element).attr('src') ?? $(element).attr('data-src');
      addImage(
        url,
        $(element).attr('alt') ?? undefined,
        parseOptionalInt($(element).attr('width')),
        parseOptionalInt($(element).attr('height')),
      );
    });

    return images;
  }

  private extractLinksFromHtml($: cheerio.CheerioAPI, sourceUrl: string): ContentReference[] {
    const links: ContentReference[] = [];
    const seen = new Set<string>();

    $('article a[href], main a[href]').each((index, element) => {
      const href = $(element).attr('href');
      if (!href || href.startsWith('#') || seen.has(href)) {
        return;
      }

      seen.add(href);
      links.push({
        url: new URL(href, sourceUrl).toString(),
        text: $(element).text().trim() || undefined,
        position: index,
      });
    });

    return links;
  }
}

function extractArticleBody(
  $: cheerio.CheerioAPI,
  summary: string | undefined,
  title: string,
): string {
  const paragraphs = $('article p, main p')
    .map((_, element) => $(element).text().trim())
    .get()
    .filter((text) => text.length > 0);

  if (paragraphs.length > 0) {
    return paragraphs.join('\n\n');
  }

  const articleText = $('article').text().trim() || $('main').text().trim();
  if (articleText) {
    return articleText;
  }

  return summary ?? title;
}

function isRelevantFormula1Image(url: string): boolean {
  if (!url.includes('media.formula1.com')) {
    return false;
  }

  if (url.includes('fallbackdriver') || url.includes('/w_64/')) {
    return false;
  }

  return true;
}

function decodeHtml(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }

  return cheerio.load(`<div>${value}</div>`)('div').text();
}

function parseOptionalInt(value: string | undefined): number | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
}
