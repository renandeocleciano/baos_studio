import { describe, expect, it } from 'vitest';
import { Formula1Normalizer } from './formula1.normalizer';

describe('Formula1Normalizer', () => {
  const normalizer = new Formula1Normalizer();

  it('normalizes HTML article payload into ContentItem', () => {
    const html = `
      <html lang="en">
        <head>
          <meta property="og:title" content="Russell seals Austrian GP victory" />
          <meta name="description" content="George Russell wins in Austria." />
          <meta property="og:url" content="https://www.formula1.com/en/latest/article/russell-wins.abc123" />
          <meta property="og:image" content="https://media.formula1.com/image/upload/c_fill/test.webp" />
        </head>
        <body>
          <article>
            <p>George Russell took victory at the Red Bull Ring.</p>
            <img src="https://media.formula1.com/image/upload/c_fill/body.webp" alt="Russell celebrates" width="800" height="450" />
            <a href="https://www.formula1.com/en/drivers.html">Drivers</a>
          </article>
        </body>
      </html>
    `;

    const result = normalizer.normalize({
      source: 'formula1',
      sourceUrl: 'https://www.formula1.com/en/latest/article/russell-wins.abc123',
      mimeType: 'html',
      payload: html,
      fetchedAt: new Date('2025-06-28T12:00:00.000Z'),
    });

    expect(result.source).toBe('formula1');
    expect(result.title).toBe('Russell seals Austrian GP victory');
    expect(result.summary).toBe('George Russell wins in Austria.');
    expect(result.body).toContain('George Russell took victory');
    expect(result.author).toBe('Formula 1');
    expect(result.images.length).toBeGreaterThan(0);
    expect(result.images.every((image) => image.url.includes('media.formula1.com'))).toBe(true);
    expect(result.references.some((link) => link.url.includes('/drivers'))).toBe(true);
    expect(result.contentHash).toHaveLength(64);
  });

  it('ignores non-relevant driver avatar images', () => {
    const html = `
      <html lang="en">
        <head>
          <meta property="og:title" content="Headline" />
          <meta property="og:url" content="https://www.formula1.com/en/latest/article/test.1" />
        </head>
        <body>
          <article>
            <img src="https://media.formula1.com/image/upload/c_lfill,w_64/q_auto/fallbackdriver.webp" />
          </article>
        </body>
      </html>
    `;

    const result = normalizer.normalize({
      source: 'formula1',
      sourceUrl: 'https://www.formula1.com/en/latest/article/test.1',
      mimeType: 'html',
      payload: html,
      fetchedAt: new Date(),
    });

    expect(result.images).toHaveLength(0);
  });
});
