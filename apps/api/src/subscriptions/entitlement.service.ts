import { Injectable } from '@nestjs/common';
import {
  InternalAccessRole,
  Subscription,
  SubscriptionStatus,
  UserRole,
} from '@prisma/client';

import { PrismaService } from '../database/prisma.service';
import { SubscriptionLifecycleService } from './subscription-lifecycle.service';
import {
  SubscriptionEntitlements,
  SubscriptionStatusResponse,
} from './subscription.types';

@Injectable()
export class EntitlementService {
  constructor(
    private readonly lifecycle: SubscriptionLifecycleService,
    private readonly prisma: PrismaService,
  ) {}

  async getEntitlements(userId: string): Promise<SubscriptionEntitlements> {
    const [subscription, user] = await Promise.all([
      this.lifecycle.expireIfNeeded(userId),
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          role: true,
          internalGrants: {
            where: {
              revokedAt: null,
              OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            },
            select: { role: true },
            take: 1,
          },
        },
      }),
    ]);
    const status: SubscriptionStatusResponse =
      subscription?.status ?? 'FREE';
    const internalRole = user?.internalGrants[0]?.role;
    const role: SubscriptionEntitlements['role'] =
      user?.role === UserRole.SUPER_ADMIN
        ? 'SUPER_ADMIN'
        : user?.role === UserRole.ADMIN
          ? 'ADMIN'
          : internalRole === InternalAccessRole.DEVELOPER ||
              internalRole === InternalAccessRole.INTERNAL_TESTER
            ? internalRole
            : 'USER';
    const premium =
      this.hasPremiumAccess(subscription) ||
      role === 'SUPER_ADMIN' ||
      role === InternalAccessRole.DEVELOPER ||
      role === InternalAccessRole.INTERNAL_TESTER;

    return {
      plan: premium ? 'PREMIUM' : 'FREE',
      status,
      premium,
      features: premium ? ['advanced_solar_recommendations'] : [],
      role,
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
