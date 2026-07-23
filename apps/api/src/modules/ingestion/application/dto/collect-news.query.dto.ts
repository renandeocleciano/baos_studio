import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';
import type { SupportedCollectorSource } from '@baos/collector';

const COLLECTOR_SOURCES: SupportedCollectorSource[] = ['formula1'];

export class CollectNewsQueryDto {
  @IsOptional()
  @IsIn(COLLECTOR_SOURCES)
  source?: SupportedCollectorSource;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  startPage?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  endPage?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  pageDelayMs?: number;
}
