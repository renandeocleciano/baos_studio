import { IsOptional, IsUUID } from 'class-validator';

export class ExtractKnowledgeDto {
  @IsUUID()
  contentItemId!: string;

  @IsOptional()
  @IsUUID()
  rawContentId?: string;

  @IsOptional()
  targetLanguage?: string;
}
