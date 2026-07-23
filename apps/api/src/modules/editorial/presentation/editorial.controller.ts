import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { CreateEditorialPackageService } from '../application/create-editorial-package.service';
import type { EditorialPackageResponse } from '../application/editorial-package.mapper';
import type { CreativePlanResponse } from '../application/creative-plan.mapper';
import type { FinalSlideAssetResponse } from '../application/final-slide-asset.mapper';
import { GetEditorialPackageService } from '../application/get-editorial-package.service';
import { ComposeEditorialPackageService } from '../application/compose-editorial-package.service';
import { ListEditorialPackageAssetsService } from '../application/list-editorial-package-assets.service';
import { ListFinalSlidesService } from '../application/list-final-slides.service';
import { ListEditorialPackagesService } from '../application/list-editorial-packages.service';
import {
  RenderEditorialPackageService,
  type RenderEditorialPackageResponse,
} from '../application/render-editorial-package.service';
import { CreateEditorialPackageDto } from './dto/create-editorial-package.dto';
import { ListEditorialPackagesQueryDto } from './dto/list-editorial-packages.query.dto';

@Controller('editorial/packages')
export class EditorialController {
  constructor(
    private readonly createEditorialPackageService: CreateEditorialPackageService,
    private readonly listEditorialPackagesService: ListEditorialPackagesService,
    private readonly getEditorialPackageService: GetEditorialPackageService,
    private readonly composeEditorialPackageService: ComposeEditorialPackageService,
    private readonly renderEditorialPackageService: RenderEditorialPackageService,
    private readonly listEditorialPackageAssetsService: ListEditorialPackageAssetsService,
    private readonly listFinalSlidesService: ListFinalSlidesService,
  ) {}

  @Post('create')
  @HttpCode(201)
  create(@Body() body: CreateEditorialPackageDto): Promise<EditorialPackageResponse> {
    return this.createEditorialPackageService.create(body);
  }

  @Get()
  list(@Query() query: ListEditorialPackagesQueryDto): Promise<EditorialPackageResponse[]> {
    return this.listEditorialPackagesService.list(query.limit ?? 20);
  }

  @Get(':id/final-slides')
  listFinalSlides(@Param('id') id: string): Promise<FinalSlideAssetResponse[]> {
    return this.listFinalSlidesService.list(id);
  }

  @Get(':id/assets')
  listAssets(@Param('id') id: string) {
    return this.listEditorialPackageAssetsService.list(id);
  }

  @Get(':id')
  getById(@Param('id') id: string): Promise<EditorialPackageResponse> {
    return this.getEditorialPackageService.getById(id);
  }

  @Post(':id/creative/compose')
  @HttpCode(200)
  compose(@Param('id') id: string): Promise<CreativePlanResponse> {
    return this.composeEditorialPackageService.compose(id);
  }

  @Post(':id/render')
  @HttpCode(200)
  render(@Param('id') id: string): Promise<RenderEditorialPackageResponse> {
    return this.renderEditorialPackageService.render(id);
  }
}
