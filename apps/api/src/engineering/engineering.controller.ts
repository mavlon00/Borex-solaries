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
import { PremiumEntitlementGuard } from '../subscriptions/premium-entitlement.guard';
import {
  CreateEngineeringCalculationDto,
  UpdateEngineeringCalculationDto,
} from './dtos/engineering-calculation.dto';
import { SolarResourceRequestDto } from './dtos/engineering-calculation.dto';
import {
  EngineeringCalculationResponse,
  EngineeringService,
} from './engineering.service';

@Controller('engineering')
@UseGuards(JwtAuthGuard, PremiumEntitlementGuard)
export class EngineeringController {
  constructor(private readonly service: EngineeringService) {}

  @Post('calculations')
  create(
    @CurrentUser() user: { id: string } | undefined,
    @Body() dto: CreateEngineeringCalculationDto,
  ): Promise<EngineeringCalculationResponse> {
    return this.service.create(user!.id, dto);
  }

  @Get('calculations')
  findAll(
    @CurrentUser() user: { id: string } | undefined,
  ): Promise<EngineeringCalculationResponse[]> {
    return this.service.findAll(user!.id);
  }

  @Get('solar-provider/status')
  getSolarProviderStatus(): Promise<{
    status: 'available' | 'unavailable';
    reason?: string;
  }> {
    return this.service.getSolarProviderStatus();
  }

  @Post('solar-resource')
  lookupSolarResource(
    @Body() dto: SolarResourceRequestDto,
  ): Promise<{
    status: 'available' | 'unavailable';
    resource?: unknown;
    reason?: string;
  }> {
    return this.service.lookupSolarResource(dto).then((result) =>
      result.status === 'available'
        ? { status: 'available', resource: result.resource }
        : { status: 'unavailable', reason: result.reason },
    );
  }

  @Get('calculations/:id')
  findOne(
    @CurrentUser() user: { id: string } | undefined,
    @Param('id') id: string,
  ): Promise<EngineeringCalculationResponse> {
    return this.service.findOne(user!.id, id);
  }

  @Patch('calculations/:id')
  update(
    @CurrentUser() user: { id: string } | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateEngineeringCalculationDto,
  ): Promise<EngineeringCalculationResponse> {
    return this.service.update(user!.id, id, dto);
  }
}
