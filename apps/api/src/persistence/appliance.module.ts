import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ApplianceController } from './appliance.controller';
import { ApplianceService } from './appliance.service';

@Module({
  imports: [AuthModule],
  controllers: [ApplianceController],
  providers: [ApplianceService],
})
export class ApplianceModule {}
