import { InternalAccessRole, SubscriptionStatus, UserRole } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../database/prisma.service';
import { SubscriptionLifecycleService } from './subscription-lifecycle.service';
import { EntitlementService } from './entitlement.service';

function createService(
  role: UserRole,
  internalRole?: InternalAccessRole,
  subscription: {
    status: SubscriptionStatus;
    trialEndsAt: Date | null;
    currentPeriodEnd: Date | null;
  } | null = null,
) {
  const lifecycle = {
    expireIfNeeded: vi.fn(async () => subscription),
  } as unknown as SubscriptionLifecycleService;
  const prisma = {
    user: {
      findUnique: vi.fn(async () => ({
        role,
        internalGrants: internalRole ? [{ role: internalRole }] : [],
      })),
    },
  } as unknown as PrismaService;
  return { service: new EntitlementService(lifecycle, prisma), prisma };
}

describe('EntitlementService internal access', () => {
  it('grants Premium entitlement to active developer access without a subscription', async () => {
    const { service } = createService(
      UserRole.USER,
      InternalAccessRole.DEVELOPER,
    );

    await expect(service.getEntitlements('developer-id')).resolves.toMatchObject({
      plan: 'PREMIUM',
      premium: true,
      role: 'DEVELOPER',
    });
  });

  it('grants Premium entitlement to the super administrator', async () => {
    const { service } = createService(UserRole.SUPER_ADMIN);

    await expect(service.getEntitlements('owner-id')).resolves.toMatchObject({
      premium: true,
      role: 'SUPER_ADMIN',
    });
  });

  it('keeps an ordinary free account on Free entitlement', async () => {
    const { service, prisma } = createService(UserRole.USER);

    await expect(service.getEntitlements('customer-id')).resolves.toMatchObject({
      plan: 'FREE',
      premium: false,
      role: 'USER',
    });
    expect(prisma.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          internalGrants: expect.objectContaining({
            where: expect.objectContaining({
              revokedAt: null,
              OR: expect.arrayContaining([
                { expiresAt: null },
                { expiresAt: expect.objectContaining({ gt: expect.any(Date) }) },
              ]),
            }),
          }),
        }),
      }),
    );
  });

  it('preserves active subscription access when there is no internal grant', async () => {
    const { service } = createService(UserRole.USER, undefined, {
      status: SubscriptionStatus.ACTIVE,
      trialEndsAt: null,
      currentPeriodEnd: new Date(Date.now() + 60_000),
    });

    await expect(service.getEntitlements('paying-user-id')).resolves.toMatchObject({
      plan: 'PREMIUM',
      premium: true,
      role: 'USER',
    });
  });
});
