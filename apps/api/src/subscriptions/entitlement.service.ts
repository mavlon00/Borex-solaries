import { Injectable } from '@nestjs/common';
import { Subscription, SubscriptionStatus } from '@prisma/client';

import { SubscriptionLifecycleService } from './subscription-lifecycle.service';
import {
  SubscriptionEntitlements,
  SubscriptionStatusResponse,
} from './subscription.types';

@Injectable()
export class EntitlementService {
  constructor(
    private readonly lifecycle: SubscriptionLifecycleService,
  ) {}

  async getEntitlements(userId: string): Promise<SubscriptionEntitlements> {
    const subscription = await this.lifecycle.expireIfNeeded(userId);
    const status: SubscriptionStatusResponse =
      subscription?.status ?? 'FREE';
    const premium = this.hasPremiumAccess(subscription);

    return {
      plan: premium ? 'PREMIUM' : 'FREE',
      status,
      premium,
      features: premium ? ['advanced_solar_recommendations'] : [],
    };
  }

  private hasPremiumAccess(subscription: Subscription | null): boolean {
    if (!subscription) {
      return false;
    }
    if (
      subscription.status !== SubscriptionStatus.TRIALING &&
      subscription.status !== SubscriptionStatus.ACTIVE &&
      subscription.status !== SubscriptionStatus.CANCELED
    ) {
      return false;
    }

    const effectiveEnd =
      subscription.status === SubscriptionStatus.TRIALING
        ? subscription.trialEndsAt
        : subscription.currentPeriodEnd;
    return effectiveEnd !== null && effectiveEnd > new Date();
  }
}
