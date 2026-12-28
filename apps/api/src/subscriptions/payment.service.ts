import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentStatus, Prisma } from '@prisma/client';
import { createHmac, createHash, randomBytes } from 'node:crypto';

import { EnvironmentVariables } from '../config/environment';
import { PrismaService } from '../database/prisma.service';
import { SubscriptionLifecycleService } from './subscription-lifecycle.service';
import { PREMIUM_MONTHLY_PRICE_KOBO } from './subscription.types';

type PaystackEnvelope = {
  status: boolean;
  message?: string;
  data?: {
    authorization_url?: string;
    reference?: string;
    status?: string;
    amount?: number;
    currency?: string;
    id?: number;
  };
};

export function verifyPaystackSignature(
  rawBody: Buffer,
  secret: string,
  signature: string | undefined,
): boolean {
  if (!signature) {
    return false;
  }
  const expected = createHmac('sha512', secret)
    .update(rawBody)
    .digest('hex');
  return expected === signature || `sha512=${expected}` === signature;
}

export type PaymentInitializeResponse = {
  reference: string;
  authorizationUrl: string;
  publicKey: string | null;
};

export type PaymentHistoryResponse = {
  transactions: readonly {
    reference: string;
    amountKobo: number;
    currency: string;
    status: PaymentStatus;
    verifiedAt: string | null;
    createdAt: string;
  }[];
};

@Injectable()
export class PaystackPaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lifecycle: SubscriptionLifecycleService,
    private readonly configService: ConfigService<EnvironmentVariables, true>,
  ) {}

  private getSecret(): string {
    const secret = this.configService.get('PAYSTACK_SECRET_KEY', { infer: true });
    if (!secret) {
      throw new ServiceUnavailableException(
        'Paystack is not configured for this environment',
      );
    }
    return secret;
  }

  private getWebhookSecret(): string {
    return (
      this.configService.get('PAYSTACK_WEBHOOK_SECRET', { infer: true }) ??
      this.getSecret()
    );
  }

  async initialize(userId: string): Promise<PaymentInitializeResponse> {
    const secret = this.getSecret();
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });
    if (!user) {
      throw new NotFoundException('Authenticated user not found');
    }

    const callbackUrl =
      this.configService.get('PAYSTACK_CALLBACK_URL', { infer: true }) ??
      undefined;
    const reference = `Borex-${randomBytes(18).toString('base64url')}`;
    await this.prisma.paymentTransaction.create({
      data: {
        userId,
        reference,
        amountKobo: PREMIUM_MONTHLY_PRICE_KOBO,
        currency: 'NGN',
        status: PaymentStatus.PENDING,
        metadata: {
          borexUserId: user.id,
          purpose: 'premium-monthly',
        } as Prisma.JsonObject,
      },
    });

    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: user.email,
        amount: PREMIUM_MONTHLY_PRICE_KOBO,
        currency: 'NGN',
        reference,
        callback_url: callbackUrl,
        metadata: {
          borexUserId: user.id,
          purpose: 'premium-monthly',
        },
      }),
    });
    const envelope = (await response.json()) as PaystackEnvelope;
    if (!response.ok || !envelope.status || !envelope.data?.authorization_url) {
      await this.prisma.paymentTransaction.update({
        where: { reference },
        data: { status: PaymentStatus.FAILED },
      });
      throw new BadRequestException(
        envelope.message ?? 'Paystack could not initialize the payment',
      );
    }

    await this.prisma.paymentTransaction.update({
      where: { reference },
      data: {
        authorizationUrl: envelope.data.authorization_url,
        metadata: {
          borexUserId: user.id,
          purpose: 'premium-monthly',
          paystackReference: envelope.data.reference ?? reference,
        } as Prisma.JsonObject,
      },
    });

    return {
      reference,
      authorizationUrl: envelope.data.authorization_url,
      publicKey:
        this.configService.get('PAYSTACK_PUBLIC_KEY', { infer: true }) ?? null,
    };
  }

  async verify(userId: string, reference: string) {
    const transaction = await this.prisma.paymentTransaction.findUnique({
      where: { reference },
    });
    if (!transaction || transaction.userId !== userId) {
      throw new NotFoundException('Payment transaction not found');
    }
    return this.verifyOwnedTransaction(transaction);
  }

  async history(userId: string): Promise<PaymentHistoryResponse> {
    const transactions = await this.prisma.paymentTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return {
      transactions: transactions.map((transaction) => ({
        reference: transaction.reference,
        amountKobo: transaction.amountKobo,
        currency: transaction.currency,
        status: transaction.status,
        verifiedAt: transaction.verifiedAt?.toISOString() ?? null,
        createdAt: transaction.createdAt.toISOString(),
      })),
    };
  }

  async handleWebhook(
    rawBody: Buffer,
    signature: string | undefined,
  ): Promise<{ status: 'ok'; duplicate: boolean }> {
    const secret = this.getWebhookSecret();
    if (!signature) {
      throw new UnauthorizedException('Missing Paystack webhook signature');
    }

    if (!verifyPaystackSignature(rawBody, secret, signature)) {
      throw new UnauthorizedException('Invalid Paystack webhook signature');
    }

    let payload: {
      event?: string;
      data?: {
        reference?: string;
        status?: string;
        amount?: number;
        currency?: string;
        id?: number;
      };
    };
    try {
      payload = JSON.parse(rawBody.toString('utf8'));
    } catch {
      throw new BadRequestException('Invalid Paystack webhook payload');
    }
    const eventId = createHash('sha256').update(rawBody).digest('hex');
    const reference = payload.data?.reference ?? null;
    const existing = await this.prisma.paymentWebhookEvent.findUnique({
      where: { eventId },
    });
    if (existing) {
      return { status: 'ok', duplicate: true };
    }

    const transaction = reference
      ? await this.prisma.paymentTransaction.findUnique({ where: { reference } })
      : null;
    await this.prisma.paymentWebhookEvent.create({
      data: {
        eventId,
        eventType: payload.event ?? 'unknown',
        reference,
        userId: transaction?.userId ?? null,
      },
    });

    if (
      payload.event === 'charge.success' &&
      payload.data?.status === 'success' &&
      transaction
    ) {
      await this.verifyOwnedTransaction(transaction);
    }
    return { status: 'ok', duplicate: false };
  }

  private async verifyOwnedTransaction(
    transaction: { id: string; userId: string; reference: string; status: PaymentStatus },
  ) {
    if (transaction.status === PaymentStatus.SUCCESS) {
      return this.prisma.paymentTransaction.findUnique({
        where: { id: transaction.id },
      });
    }

    const secret = this.getSecret();
    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(transaction.reference)}`,
      {
        headers: { Authorization: `Bearer ${secret}` },
      },
    );
    const envelope = (await response.json()) as PaystackEnvelope;
    if (!response.ok || !envelope.status || !envelope.data) {
      throw new BadRequestException(
        envelope.message ?? 'Paystack verification failed',
      );
    }
    const data = envelope.data;
    if (
      data.reference !== transaction.reference ||
      data.status !== 'success' ||
      data.currency !== 'NGN' ||
      data.amount !== PREMIUM_MONTHLY_PRICE_KOBO
    ) {
      await this.prisma.paymentTransaction.update({
        where: { id: transaction.id },
        data: { status: PaymentStatus.FAILED },
      });
      throw new BadRequestException(
        'Paystack transaction did not match the expected premium subscription',
      );
    }

    const result = await this.prisma.$transaction(async (prismaTransaction) => {
      const updated = await prismaTransaction.paymentTransaction.update({
        where: { id: transaction.id },
        data: {
          status: PaymentStatus.SUCCESS,
          paystackTransactionId: data.id ?? null,
          verifiedAt: new Date(),
        },
      });
      await this.lifecycle.activate(
        transaction.userId,
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      );
      return updated;
    });
    return result;
  }
}
