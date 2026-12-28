import { Controller, Get, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { EngineeringAdminGuard } from '../engineering/admin.guard';
import {
  HealthResponse,
  HealthService,
  LivenessResponse,
  OperationalMetricsResponse,
  ProviderHealthResponse,
} from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  check(): Promise<HealthResponse> {
    return this.healthService.check();
  }

  @Get('live')
  live(): LivenessResponse {
    return this.healthService.liveness();
  }

  @Get('ready')
  ready(): Promise<HealthResponse> {
    return this.healthService.readiness();
  }

  @Get('providers')
  @UseGuards(JwtAuthGuard, EngineeringAdminGuard)
  providers(): ProviderHealthResponse {
    return this.healthService.providerHealth();
  }

  @Get('metrics')
  @UseGuards(JwtAuthGuard, EngineeringAdminGuard)
  metrics(): OperationalMetricsResponse {
    return this.healthService.getMetrics();
  }
}
