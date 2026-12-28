import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Resend } from 'resend';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { PrismaService } from '../database/prisma.service';
import { SubscriptionLifecycleService } from './subscription-lifecycle.service';
import { SubscriptionModule } from './subscription.module';

interface AuthBody {
  accessToken: string;
  user: { id: string };
}

describe.skipIf(!process.env.DATABASE_URL)(
  'subscription lifecycle and entitlements',
  () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let lifecycle: SubscriptionLifecycleService;
    let baseUrl: string;

    beforeAll(async () => {
      const moduleBuilder = Test.createTestingModule({
        imports: [
          ConfigModule.forRoot({
            isGlobal: true,
            load: [
              () => ({
                NODE_ENV: 'test',
                PORT: 3001,
                DATABASE_URL: process.env.DATABASE_URL,
                CORS_ORIGINS: 'http://localhost:5173',
                JWT_ACCESS_SECRET:
                  'test-access-secret-123456789012345678901234',
                ACCESS_TOKEN_TTL_SECONDS: 900,
                REFRESH_TOKEN_TTL_SECONDS: 604800,
                COOKIE_SECURE: false,
                COOKIE_SAME_SITE: 'strict',
                CSRF_SECRET: 'test-csrf-secret-123456789012345678901234',
              }),
            ],
          }),
          DatabaseModule,
          AuthModule,
          SubscriptionModule,
        ],
      });
      moduleBuilder.overrideGuard(ThrottlerGuard).useValue({
        canActivate: () => true,
      });
      moduleBuilder.overrideProvider(Resend).useValue({
        emails: {
          send: async () => ({ data: { id: 'mock-email-id' }, error: null }),
        },
      });
      const module = await moduleBuilder.compile();

      app = module.createNestApplication();
      app.setGlobalPrefix('api/v1');
      app.useGlobalPipes(
        new ValidationPipe({
          whitelist: true,
          forbidNonWhitelisted: true,
          transform: true,
        }),
      );
      await app.init();
      await app.listen(0, '127.0.0.1');

      prisma = module.get(PrismaService);
      lifecycle = module.get(SubscriptionLifecycleService);
      const address = app.getHttpServer().address() as { port: number };
      baseUrl = `http://127.0.0.1:${address.port}/api/v1`;
    });

    beforeEach(async () => {
      await prisma.subscription.deleteMany();
      await prisma.authSession.deleteMany();
      await prisma.user.deleteMany();
    });

    afterAll(async () => {
      await app.close();
    });

    it('returns public plans and free entitlements without backdated trials', async () => {
      const plans = await fetch(`${baseUrl}/subscriptions/plans`);
      expect(plans.status).toBe(200);
      await expect(plans.json()).resolves.toMatchObject({
        plans: [
          {
            id: 'FREE',
            currency: 'NGN',
            monthlyPriceKobo: 0,
          },
          {
            id: 'PREMIUM',
            currency: 'NGN',
            monthlyPriceKobo: 500000,
            trialDays: 7,
          },
        ],
      });

      const user = await register('free@example.com');
      const current = await request(
        '/subscriptions/current',
        'GET',
        user.accessToken,
      );
      expect(current.status).toBe(200);
      await expect(current.json()).resolves.toMatchObject({
        plan: 'FREE',
        status: 'FREE',
        premiumAccess: false,
      });

      const entitlements = await request(
        '/subscriptions/entitlements',
        'GET',
        user.accessToken,
      );
      await expect(entitlements.json()).resolves.toMatchObject({
        plan: 'FREE',
        status: 'FREE',
        premium: false,
        features: [],
      });
      expect(
        await prisma.subscription.findUnique({
          where: { userId: user.user.id },
        }),
      ).toBeNull();
    });

    it('starts one seven-day trial and rejects duplicate trial activation', async () => {
      const user = await register('trial@example.com');
      const trial = await request(
        '/subscriptions/trials',
        'POST',
        user.accessToken,
      );
      expect(trial.status).toBe(201);
      const trialBody = (await trial.json()) as {
        status: string;
        trialStartedAt: string;
        trialEndsAt: string;
        currency: string;
        monthlyPriceKobo: number;
        premiumAccess: boolean;
      };
      expect(trialBody).toMatchObject({
        status: 'TRIALING',
        currency: 'NGN',
        monthlyPriceKobo: 500000,
        premiumAccess: true,
      });
      expect(
        Date.parse(trialBody.trialEndsAt) -
          Date.parse(trialBody.trialStartedAt),
      ).toBe(7 * 24 * 60 * 60 * 1000);

      const duplicate = await request(
        '/subscriptions/trials',
        'POST',
        user.accessToken,
      );
      expect(duplicate.status).toBe(409);

      const entitlements = await request(
        '/subscriptions/entitlements',
        'GET',
        user.accessToken,
      );
      await expect(entitlements.json()).resolves.toMatchObject({
        status: 'TRIALING',
        premium: true,
      });
    });

    it('enforces active Premium access and rejects direct API bypass attempts', async () => {
      const user = await register('active@example.com');
      await lifecycle.activate(
        user.user.id,
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      );

      const entitlements = await request(
        '/subscriptions/entitlements',
        'GET',
        user.accessToken,
      );
      await expect(entitlements.json()).resolves.toMatchObject({
        status: 'ACTIVE',
        premium: true,
      });

      const premiumAccess = await request(
        '/subscriptions/premium-access',
        'GET',
        user.accessToken,
      );
      expect(premiumAccess.status).toBe(200);

      const bypass = await request(
        '/subscriptions/entitlements',
        'POST',
        user.accessToken,
        { premium: true, status: 'ACTIVE' },
      );
      expect(bypass.status).toBe(404);
    });

    it('cancels without losing access until expiry and expires afterward', async () => {
      const user = await register('cancel@example.com');
      await request('/subscriptions/trials', 'POST', user.accessToken);

      const canceled = await request(
        '/subscriptions/cancel',
        'POST',
        user.accessToken,
      );
      expect(canceled.status).toBe(200);
      const canceledBody = (await canceled.json()) as {
        status: string;
        currentPeriodEnd: string;
        premiumAccess: boolean;
      };
      expect(canceledBody).toMatchObject({
        status: 'CANCELED',
        premiumAccess: true,
      });

      await prisma.subscription.update({
        where: { userId: user.user.id },
        data: { currentPeriodEnd: new Date(Date.now() - 1000) },
      });
      const expired = await request(
        '/subscriptions/entitlements',
        'GET',
        user.accessToken,
      );
      await expect(expired.json()).resolves.toMatchObject({
        status: 'EXPIRED',
        premium: false,
      });
    });

    it('expires a trial and rejects unauthorized premium access', async () => {
      const user = await register('expire@example.com');
      await request('/subscriptions/trials', 'POST', user.accessToken);
      await prisma.subscription.update({
        where: { userId: user.user.id },
        data: { trialEndsAt: new Date(Date.now() - 1000) },
      });

      const expired = await request(
        '/subscriptions/entitlements',
        'GET',
        user.accessToken,
      );
      await expect(expired.json()).resolves.toMatchObject({
        status: 'EXPIRED',
        premium: false,
      });

      const unauthorized = await fetch(
        `${baseUrl}/subscriptions/premium-access`,
      );
      expect(unauthorized.status).toBe(401);

      const free = await register('forbidden@example.com');
      const forbidden = await request(
        '/subscriptions/premium-access',
        'GET',
        free.accessToken,
      );
      expect(forbidden.status).toBe(403);
    });

    async function register(email: string): Promise<AuthBody> {
      const response = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'Subscription User',
          email,
          password: 'correct-horse-battery',
        }),
      });
      expect(response.status).toBe(201);
      return (await response.json()) as AuthBody;
    }

    async function request(
      path: string,
      method: string,
      accessToken?: string,
      body?: Record<string, unknown>,
    ): Promise<Response> {
      return fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          'content-type': 'application/json',
          ...(accessToken
            ? { authorization: `Bearer ${accessToken}` }
            : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    }
  },
);
