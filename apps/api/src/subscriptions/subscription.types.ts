import { SubscriptionStatus } from '@prisma/client';

export const PREMIUM_MONTHLY_PRICE_KOBO = 500_000;
export const PREMIUM_TRIAL_DAYS = 7;

export type SubscriptionStatusResponse = SubscriptionStatus | 'FREE';

export interface SubscriptionPlan {
  id: 'FREE' | 'PREMIUM';
  name: 'Free' | 'Premium';
  currency: 'NGN';
  monthlyPriceKobo: number;
  trialDays: number | null;
  features: string[];
}

export interface SubscriptionPlansResponse {
  plans: SubscriptionPlan[];
}

export interface SubscriptionCurrent {
  plan: 'FREE' | 'PREMIUM';
  status: SubscriptionStatusResponse;
  currency: 'NGN';
  monthlyPriceKobo: number;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  canceledAt: string | null;
  premiumAccess: boolean;
}

export interface SubscriptionEntitlements {
  plan: 'FREE' | 'PREMIUM';
  status: SubscriptionStatusResponse;
  premium: boolean;
  features: string[];
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN' | 'DEVELOPER' | 'INTERNAL_TESTER';
}
