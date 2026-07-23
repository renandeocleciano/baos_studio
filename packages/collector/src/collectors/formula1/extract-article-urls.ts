import * as cheerio from 'cheerio';

const FORMULA1_ORIGIN = 'https://www.formula1.com';
const ARTICLE_PATH = '/latest/article/';

export function extractFormula1ArticleUrls(html: string, limit: number): string[] {
  const $ = cheerio.load(html);
  const seen = new Set<string>();
  const urls: string[] = [];

  $('a[href]').each((_, element) => {
    const href = $(element).attr('href');
    if (!href || !href.includes(ARTICLE_PATH)) {
      return;
    }

    const absoluteUrl = new URL(href, FORMULA1_ORIGIN).toString();
    if (seen.has(absoluteUrl)) {
      return;
    }

    seen.add(absoluteUrl);
    urls.push(absoluteUrl);
  });

  if (limit <= 0) {
    return urls;
  }

  return urls.slice(0, limit);
}
