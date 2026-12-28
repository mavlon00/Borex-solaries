import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { SubscriptionModule } from '../subscriptions/subscription.module';
import { PremiumEntitlementGuard } from '../subscriptions/premium-entitlement.guard';
import { EngineeringController } from './engineering.controller';
import { EngineeringCatalogueController } from './catalogue.controller';
import { EngineeringCatalogueService } from './catalogue.service';
import { EngineeringAdminGuard } from './admin.guard';
import { EngineeringService } from './engineering.service';
import {
  PvgisProvider,
  SolarProviderService,
} from './solar-provider';

@Module({
  imports: [AuthModule, SubscriptionModule],
  controllers: [EngineeringController, EngineeringCatalogueController],
  providers: [
    EngineeringService,
    PvgisProvider,
    SolarProviderService,
    EngineeringCatalogueService,
    EngineeringAdminGuard,
    PremiumEntitlementGuard,
  ],
})
export class EngineeringModule {}
