export type SubscriptionStatus =
  | 'FREE'
  | 'TRIALING'
  | 'ACTIVE'
  | 'PAST_DUE'
  | 'CANCELED'
  | 'EXPIRED';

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
  status: SubscriptionStatus;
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
  status: SubscriptionStatus;
  premium: boolean;
  features: string[];
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN' | 'DEVELOPER' | 'INTERNAL_TESTER';
}

export interface PaymentInitializeResponse {
  reference: string;
  authorizationUrl: string;
  publicKey: string | null;
}

export interface PaymentHistoryTransaction {
  reference: string;
  amountKobo: number;
  currency: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'ABANDONED';
  verifiedAt: string | null;
  createdAt: string;
}
