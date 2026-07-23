import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ExtractKnowledgeService } from '../application/extract-knowledge.service';
import type { EditorialKnowledgeResponse } from '../application/editorial-knowledge.mapper';
import { GetKnowledgeService } from '../application/get-knowledge.service';
import { ListKnowledgeService } from '../application/list-knowledge.service';
import { ExtractKnowledgeDto } from './dto/extract-knowledge.dto';
import { ExtractKnowledgeQueryDto } from './dto/extract-knowledge.query.dto';
import { ListKnowledgeQueryDto } from './dto/list-knowledge.query.dto';

@Controller('knowledge')
export class KnowledgeController {
  constructor(
    private readonly listKnowledgeService: ListKnowledgeService,
    private readonly getKnowledgeService: GetKnowledgeService,
    private readonly extractKnowledgeService: ExtractKnowledgeService,
  ) {}

  @Get()
  list(@Query() query: ListKnowledgeQueryDto): Promise<EditorialKnowledgeResponse[]> {
    return this.listKnowledgeService.list(query.limit ?? 20);
  }

  @Get(':id')
  getById(@Param('id') id: string): Promise<EditorialKnowledgeResponse> {
    return this.getKnowledgeService.getById(id);
  }

  @Post('extract')
  @HttpCode(202)
  extract(@Body() body: ExtractKnowledgeDto, @Query() query: ExtractKnowledgeQueryDto) {
    return this.extractKnowledgeService.enqueue(body, { force: query.force === true });
  }
}
