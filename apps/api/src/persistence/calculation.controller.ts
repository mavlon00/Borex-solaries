import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateCalculationDto } from './dtos/calculation.dto';
import {
  CalculationResponse,
  CalculationService,
} from './calculation.service';

@Controller('calculations')
@UseGuards(JwtAuthGuard)
export class CalculationController {
  constructor(private readonly service: CalculationService) {}

  @Post()
  create(
    @CurrentUser() user: { id: string } | undefined,
    @Body() dto: CreateCalculationDto,
  ): Promise<CalculationResponse> {
    return this.service.create(user!.id, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string } | undefined,
  ): Promise<CalculationResponse[]> {
    return this.service.findAll(user!.id);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: { id: string } | undefined,
    @Param('id') id: string,
  ): Promise<CalculationResponse> {
    return this.service.findOne(user!.id, id);
  }
}
