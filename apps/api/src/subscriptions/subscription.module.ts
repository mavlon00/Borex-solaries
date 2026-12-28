import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { EntitlementService } from './entitlement.service';
import { PremiumEntitlementGuard } from './premium-entitlement.guard';
import { SubscriptionController } from './subscription.controller';
import { SubscriptionLifecycleService } from './subscription-lifecycle.service';
import { SubscriptionService } from './subscription.service';
import { PaystackPaymentService } from './payment.service';

@Module({
  imports: [AuthModule],
  controllers: [SubscriptionController],
  providers: [
    SubscriptionLifecycleService,
    EntitlementService,
    PaystackPaymentService,
    SubscriptionService,
    PremiumEntitlementGuard,
  ],
  exports: [
    SubscriptionLifecycleService,
    EntitlementService,
  ],
})
export class SubscriptionModule {}
