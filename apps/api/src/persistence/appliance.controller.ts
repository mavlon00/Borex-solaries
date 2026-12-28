import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  CreateApplianceDto,
  UpdateApplianceDto,
} from './dtos/appliance.dto';
import {
  ApplianceResponse,
  ApplianceService,
} from './appliance.service';

@Controller('appliances')
@UseGuards(JwtAuthGuard)
export class ApplianceController {
  constructor(private readonly service: ApplianceService) {}

  @Post()
  create(
    @CurrentUser() user: { id: string } | undefined,
    @Body() dto: CreateApplianceDto,
  ): Promise<ApplianceResponse> {
    return this.service.create(user!.id, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string } | undefined,
  ): Promise<ApplianceResponse[]> {
    return this.service.findAll(user!.id);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: { id: string } | undefined,
    @Param('id') id: string,
  ): Promise<ApplianceResponse> {
    return this.service.findOne(user!.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { id: string } | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateApplianceDto,
  ): Promise<ApplianceResponse> {
    return this.service.update(user!.id, id, dto);
  }

  @Delete(':id')
  delete(
    @CurrentUser() user: { id: string } | undefined,
    @Param('id') id: string,
  ): Promise<{ status: 'ok' }> {
    return this.service.delete(user!.id, id);
  }
}
