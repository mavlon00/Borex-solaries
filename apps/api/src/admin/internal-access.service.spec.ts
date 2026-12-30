import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InternalAccessRole, UserRole } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../database/prisma.service';
import { InternalAccessService } from './internal-access.service';

function createService(options?: {
  target?: { id: string; role: UserRole } | null;
  existingGrant?: { id: string } | null;
}) {
  const transaction = {
    internalAccessGrant: {
      findMany: vi.fn(async () => []),
      findFirst: vi.fn(async () => options?.existingGrant ?? null),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: 'grant-id',
        ...data,
      })),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    internalAccessAudit: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => data),
    },
  };
  const prisma = {
    user: {
      findUnique: vi.fn(async () =>
        options && 'target' in options
          ? options.target ?? null
          : { id: 'target-id', role: UserRole.USER },
      ),
    },
    $transaction: vi.fn(async (operation: (tx: typeof transaction) => unknown) =>
      operation(transaction),
    ),
  } as unknown as PrismaService;
  return { service: new InternalAccessService(prisma), prisma, transaction };
}

describe('InternalAccessService', () => {
  it('grants existing engineers an audited developer role without creating subscription records', async () => {
    const { service, transaction, prisma } = createService();

    await expect(
      service.grant('super-admin-id', {
        email: ' Engineer@Example.com ',
        role: InternalAccessRole.DEVELOPER,
      }),
    ).resolves.toMatchObject({
      id: 'grant-id',
      userId: 'target-id',
      role: InternalAccessRole.DEVELOPER,
      grantedByUserId: 'super-admin-id',
    });

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { normalizedEmail: 'engineer@example.com' },
      select: { id: true, role: true },
    });
    expect(transaction.internalAccessAudit.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'GRANTED',
          actorId: 'super-admin-id',
          targetId: 'target-id',
        }),
      }),
    );
    expect(transaction).not.toHaveProperty('subscription');
    expect(transaction).not.toHaveProperty('paymentTransaction');
  });

  it('does not allow assigning super administrator through a team grant', async () => {
    const { service, prisma } = createService();

    await expect(
      service.grant('super-admin-id', {
        email: 'engineer@example.com',
        role: InternalAccessRole.SUPER_ADMIN,
      }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('requires an existing user account', async () => {
    const { service } = createService({ target: null });

    await expect(
      service.grant('super-admin-id', {
        email: 'new@example.com',
        role: InternalAccessRole.INTERNAL_TESTER,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects an account that already has an active internal grant', async () => {
    const { service } = createService({
      existingGrant: { id: 'current-grant' },
    });

    await expect(
      service.grant('super-admin-id', {
        email: 'engineer@example.com',
        role: InternalAccessRole.INTERNAL_TESTER,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('does not allow grants to legacy administrator accounts', async () => {
    const { service } = createService({
      target: { id: 'legacy-admin', role: UserRole.ADMIN },
    });

    await expect(
      service.grant('super-admin-id', {
        email: 'legacy@example.com',
        role: InternalAccessRole.DEVELOPER,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
