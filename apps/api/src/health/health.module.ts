import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { EngineeringModule } from '../engineering/engineering.module';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

@Module({
  imports: [AuthModule, EngineeringModule],
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
