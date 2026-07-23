import type { RawContent } from '@baos/ingestion';
import { HtmlCollector } from '../../connectors/html-collector';
import type { Collector, CollectorContext } from '../collector.interface';
import { extractFormula1ArticleUrls } from './extract-article-urls';
import {
  buildFormula1NewsListUrl,
  FORMULA1_DEFAULTS,
  FORMULA1_SOURCE,
  type Formula1CollectorConfig,
} from './formula1.config';
import { buildFormula1PageSequence, resolveFormula1Pagination, sleep } from './formula1-pagination';

export class Formula1Collector implements Collector {
  readonly source = FORMULA1_SOURCE;

  constructor(
    private readonly config: Formula1CollectorConfig = {},
    private readonly htmlCollector: HtmlCollector = new HtmlCollector(),
  ) {}

  async collect(context: CollectorContext): Promise<RawContent[]> {
    const articlesPerPageLimit =
      context.limit ?? this.config.defaultLimit ?? FORMULA1_DEFAULTS.defaultLimit;
    const locale = this.config.locale ?? FORMULA1_DEFAULTS.locale;
    const pagination = resolveFormula1Pagination(this.config.pagination);
    const pages = buildFormula1PageSequence(pagination);
    const seenArticleUrls = new Set<string>();
    const results: RawContent[] = [];

    context.logger.info('Starting Formula1 pagination', {
      source: this.source,
      startPage: pagination.startPage,
      endPage: pagination.endPage,
      articlesPerPageLimit,
    });

    for (let pageIndex = 0; pageIndex < pages.length; pageIndex++) {
      const page = pages[pageIndex]!;
      const listUrl = buildFormula1NewsListUrl(locale, page);

      context.logger.info('Downloading article list', {
        source: this.source,
        page,
        url: listUrl,
      });

      let listPage;
      try {
        listPage = await this.htmlCollector.fetchPage({ url: listUrl });
      } catch (error) {
        context.logger.error('Failed to download article list page', {
          source: this.source,
          page,
          url: listUrl,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
        continue;
      }

      const articleUrls = extractFormula1ArticleUrls(listPage.html, articlesPerPageLimit).filter(
        (url) => !seenArticleUrls.has(url),
      );

      context.logger.info('Extracting article URLs', {
        source: this.source,
        page,
        url: listUrl,
        found: articleUrls.length,
      });

      if (articleUrls.length === 0 && pagination.stopOnEmptyPage) {
        context.logger.info('Stopping Formula1 pagination — no new articles on page', {
          source: this.source,
          page,
        });
        break;
      }

      for (const articleUrl of articleUrls) {
        seenArticleUrls.add(articleUrl);

        try {
          context.logger.info('Downloading article', {
            source: this.source,
            page,
            sourceUrl: articleUrl,
          });

          const articlePage = await this.htmlCollector.fetchPage({ url: articleUrl });
          results.push(this.htmlCollector.toRawContent(this.source, articlePage));
        } catch (error) {
          context.logger.error('Failed to download article', {
            source: this.source,
            page,
            sourceUrl: articleUrl,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }

      const hasMorePages = pageIndex < pages.length - 1;
      if (hasMorePages && pagination.delayBetweenPagesMs > 0) {
        context.logger.info('Waiting between listing pages', {
          source: this.source,
          page,
          delayMs: pagination.delayBetweenPagesMs,
        });
        await sleep(pagination.delayBetweenPagesMs);
      }
    }

    context.logger.info('Formula1 pagination completed', {
      source: this.source,
      articlesCollected: results.length,
    });

    return results;
  }
}
