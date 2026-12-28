import { Injectable } from '@nestjs/common';
import { Subscription } from '@prisma/client';

import { EntitlementService } from './entitlement.service';
import { SubscriptionLifecycleService } from './subscription-lifecycle.service';
import {
  PREMIUM_MONTHLY_PRICE_KOBO,
  SubscriptionCurrent,
  SubscriptionEntitlements,
  SubscriptionPlansResponse,
} from './subscription.types';

@Injectable()
export class SubscriptionService {
  constructor(
    private readonly lifecycle: SubscriptionLifecycleService,
    private readonly entitlements: EntitlementService,
  ) {}

  getPlans(): SubscriptionPlansResponse {
    return {
      plans: [
        {
          id: 'FREE',
          name: 'Free',
          currency: 'NGN',
          monthlyPriceKobo: 0,
          trialDays: null,
          features: [
            'Basic appliance/load calculator',
            'Account and saved projects',
          ],
        },
        {
          id: 'PREMIUM',
          name: 'Premium',
          currency: 'NGN',
          monthlyPriceKobo: PREMIUM_MONTHLY_PRICE_KOBO,
          trialDays: 7,
          features: [
            'Advanced solar recommendations',
            'Professional reports',
          ],
        },
      ],
    };
  }

  async getCurrent(userId: string): Promise<SubscriptionCurrent> {
    const subscription = await this.lifecycle.expireIfNeeded(userId);
    const entitlement = await this.entitlements.getEntitlements(userId);
    return this.toCurrent(subscription, entitlement);
  }

  async getEntitlements(
    userId: string,
  ): Promise<SubscriptionEntitlements> {
    return this.entitlements.getEntitlements(userId);
  }

  async startTrial(userId: string): Promise<SubscriptionCurrent> {
    await this.lifecycle.startTrial(userId);
    return this.getCurrent(userId);
  }

  async cancel(userId: string): Promise<SubscriptionCurrent> {
    await this.lifecycle.cancel(userId);
    return this.getCurrent(userId);
  }

  private toCurrent(
    subscription: Subscription | null,
    entitlements: SubscriptionEntitlements,
  ): SubscriptionCurrent {
    if (!subscription) {
      return {
        plan: 'FREE',
        status: 'FREE',
        currency: 'NGN',
        monthlyPriceKobo: 0,
        trialStartedAt: null,
        trialEndsAt: null,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        canceledAt: null,
        premiumAccess: false,
      };
    }

    return {
      plan: 'PREMIUM',
      status: subscription.status,
      currency: 'NGN',
      monthlyPriceKobo: subscription.monthlyPriceKobo,
      trialStartedAt: subscription.trialStartedAt?.toISOString() ?? null,
      trialEndsAt: subscription.trialEndsAt?.toISOString() ?? null,
      currentPeriodStart:
        subscription.currentPeriodStart?.toISOString() ?? null,
      currentPeriodEnd:
        subscription.currentPeriodEnd?.toISOString() ?? null,
      canceledAt: subscription.canceledAt?.toISOString() ?? null,
      premiumAccess: entitlements.premium,
    };
  }
}
