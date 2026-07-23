import { Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import type { CollectRunOptions } from './application/collect-run.options';
import { CollectNewsQueryDto } from './application/dto/collect-news.query.dto';
import type { ContentItemResponse } from './application/dto/content-item.response';
import { ListContentQueryDto } from './application/dto/list-content.query.dto';
import { CollectContentService } from './application/collect-content.service';
import { ListContentService } from './application/list-content.service';

@Controller('ingestion')
export class IngestionController {
  constructor(
    private readonly collectContentService: CollectContentService,
    private readonly listContentService: ListContentService,
  ) {}

  @Post('collect')
  @HttpCode(202)
  collect(@Query() query: CollectNewsQueryDto) {
    return this.collectContentService.enqueue(
      query.source ?? 'formula1',
      toCollectRunOptions(query),
    );
  }

  @Get('contents')
  listContents(@Query() query: ListContentQueryDto): Promise<ContentItemResponse[]> {
    return this.listContentService.list(query.limit ?? 20);
  }
}

function toCollectRunOptions(query: CollectNewsQueryDto): CollectRunOptions | undefined {
  const options: CollectRunOptions = {};

  if (query.limit !== undefined) {
    options.limit = query.limit;
  }

  if (
    query.startPage !== undefined ||
    query.endPage !== undefined ||
    query.pageDelayMs !== undefined
  ) {
    options.formula1 = {
      startPage: query.startPage,
      endPage: query.endPage,
      pageDelayMs: query.pageDelayMs,
    };
  }

  return Object.keys(options).length > 0 ? options : undefined;
}
