import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { CalculationController } from './calculation.controller';
import { CalculationService } from './calculation.service';

@Module({
  imports: [AuthModule],
  controllers: [CalculationController],
  providers: [CalculationService],
})
export class CalculationModule {}
