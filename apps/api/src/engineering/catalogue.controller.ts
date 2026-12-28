import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { EngineeringAdminGuard } from './admin.guard';
import {
  CatalogueComponent,
  EngineeringCatalogueService,
} from './catalogue.service';
import {
  CreateEngineeringComponentDto,
  UpdateEngineeringComponentDto,
} from './dtos/engineering-component.dto';

@Controller('engineering/catalogue')
export class EngineeringCatalogueController {
  constructor(private readonly service: EngineeringCatalogueService) {}

  @Get()
  getCatalogue(): Promise<{
    version: string;
    components: CatalogueComponent[];
  }> {
    return this.service.getCatalogueResponse();
  }

  @Get('components/:id')
  getComponent(
    @Param('id') id: string,
  ): Promise<CatalogueComponent> {
    return this.service.getComponent(id);
  }

  @Post('components')
  @UseGuards(JwtAuthGuard, EngineeringAdminGuard)
  create(
    @CurrentUser() user: { id: string } | undefined,
    @Body() dto: CreateEngineeringComponentDto,
  ): Promise<CatalogueComponent> {
    return this.service.create(user!.id, dto);
  }

  @Patch('components/:id')
  @UseGuards(JwtAuthGuard, EngineeringAdminGuard)
  update(
    @CurrentUser() user: { id: string } | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateEngineeringComponentDto,
  ): Promise<CatalogueComponent> {
    return this.service.update(user!.id, id, dto);
  }

  @Post('components/:id/deprecate')
  @UseGuards(JwtAuthGuard, EngineeringAdminGuard)
  deprecate(
    @CurrentUser() user: { id: string } | undefined,
    @Param('id') id: string,
  ): Promise<CatalogueComponent> {
    return this.service.deprecate(user!.id, id);
  }
}
