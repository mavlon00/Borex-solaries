import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Subscription, SubscriptionStatus } from '@prisma/client';

import { PrismaService } from '../database/prisma.service';
import {
  PREMIUM_MONTHLY_PRICE_KOBO,
  PREMIUM_TRIAL_DAYS,
} from './subscription.types';

@Injectable()
export class SubscriptionLifecycleService {
  constructor(private readonly prisma: PrismaService) {}

  async startTrial(userId: string): Promise<Subscription> {
    const existing = await this.prisma.subscription.findUnique({
      where: { userId },
    });
    if (existing) {
      throw new ConflictException('A trial has already been used');
    }

    const now = new Date();
    const trialEndsAt = new Date(
      now.getTime() + PREMIUM_TRIAL_DAYS * 24 * 60 * 60 * 1000,
    );
    try {
      return await this.prisma.subscription.create({
        data: {
          userId,
          status: SubscriptionStatus.TRIALING,
          currency: 'NGN',
          monthlyPriceKobo: PREMIUM_MONTHLY_PRICE_KOBO,
          trialStartedAt: now,
          trialEndsAt,
          currentPeriodStart: now,
          currentPeriodEnd: trialEndsAt,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('A trial has already been used');
      }
      throw error;
    }
  }

  async activate(
    userId: string,
    periodEnd: Date,
  ): Promise<Subscription> {
    const now = new Date();
    const existing = await this.prisma.subscription.findUnique({
      where: { userId },
    });
    const data = {
      status: SubscriptionStatus.ACTIVE,
      currency: 'NGN',
      monthlyPriceKobo: PREMIUM_MONTHLY_PRICE_KOBO,
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      canceledAt: null,
    };

    if (!existing) {
      return this.prisma.subscription.create({
        data: {
          userId,
          ...data,
        },
      });
    }
    return this.prisma.subscription.update({
      where: { userId },
      data,
    });
  }

  async cancel(userId: string): Promise<Subscription> {
    const existing = await this.prisma.subscription.findUnique({
      where: { userId },
    });
    if (!existing) {
      throw new NotFoundException('Subscription not found');
    }
    if (existing.status === SubscriptionStatus.CANCELED) {
      return existing;
    }
    if (existing.status === SubscriptionStatus.EXPIRED) {
      throw new ConflictException('Subscription is already expired');
    }

    return this.prisma.subscription.update({
      where: { userId },
      data: {
        status: SubscriptionStatus.CANCELED,
        canceledAt: new Date(),
      },
    });
  }

  async markPastDue(userId: string): Promise<Subscription> {
    const existing = await this.prisma.subscription.findUnique({
      where: { userId },
    });
    if (!existing || existing.status !== SubscriptionStatus.ACTIVE) {
      throw new ConflictException('Active subscription not found');
    }
    return this.prisma.subscription.update({
      where: { userId },
      data: { status: SubscriptionStatus.PAST_DUE },
    });
  }

  async expireIfNeeded(userId: string): Promise<Subscription | null> {
    const existing = await this.prisma.subscription.findUnique({
      where: { userId },
    });
    if (!existing || existing.status === SubscriptionStatus.EXPIRED) {
      return existing;
    }

    const effectiveEnd =
      existing.status === SubscriptionStatus.TRIALING
        ? existing.trialEndsAt
        : existing.currentPeriodEnd;
    if (effectiveEnd && effectiveEnd <= new Date()) {
      return this.prisma.subscription.update({
        where: { userId },
        data: { status: SubscriptionStatus.EXPIRED },
      });
    }
    return existing;
  }

  async get(userId: string): Promise<Subscription | null> {
    return this.prisma.subscription.findUnique({ where: { userId } });
  }
}
