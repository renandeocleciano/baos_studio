import { describe, expect, it } from 'vitest';
import { extractFormula1ArticleUrls } from './extract-article-urls';

describe('extractFormula1ArticleUrls', () => {
  it('extracts unique article URLs from latest page HTML', () => {
    const html = `
      <a href="/en/latest/article/first-story.abc123">First</a>
      <a href="/en/latest/article/second-story.def456">Second</a>
      <a href="/en/latest/article/first-story.abc123">Duplicate</a>
    `;

    const urls = extractFormula1ArticleUrls(html, 10);

    expect(urls).toEqual([
      'https://www.formula1.com/en/latest/article/first-story.abc123',
      'https://www.formula1.com/en/latest/article/second-story.def456',
    ]);
  });
});
