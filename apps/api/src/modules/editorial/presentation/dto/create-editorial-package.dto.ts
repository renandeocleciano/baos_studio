import { IsOptional, IsUUID } from 'class-validator';

export class CreateEditorialPackageDto {
  @IsUUID()
  contentItemId!: string;

  @IsOptional()
  @IsUUID()
  editorialKnowledgeId?: string;
}
