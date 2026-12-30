import { ConfigService } from '@nestjs/config';
import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';

import { EnvironmentVariables } from '../config/environment';
import { PrismaService } from '../database/prisma.service';
import { SessionService } from './session.service';

const user = {
  id: 'user-id',
  email: 'user@example.com',
  name: 'Test User',
  createdAt: new Date('2026-01-01T00:00:00Z'),
};

function createHarness() {
  const session = {
    id: 'session-id',
    userId: user.id,
    familyId: 'session-family',
    refreshTokenHash: 'old-token-hash',
    expiresAt: new Date(Date.now() + 60_000),
    revokedAt: null as Date | null,
    replacedAt: null as Date | null,
    user,
  };
  const transaction = {
    authSession: {
      updateMany: vi.fn(async () => ({ count: 1 })),
      create: vi.fn(async (_args: { data: Record<string, unknown> }) => ({})),
      findUnique: vi.fn(async () => null),
    },
  };
  const prisma = {
    authSession: {
      findUnique: vi.fn(async () => session),
      updateMany: vi.fn(async () => ({ count: 1 })),
    },
    $transaction: vi.fn(
      async (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    ),
  } as unknown as PrismaService;
  const configService = {
    get: vi.fn((key: keyof EnvironmentVariables) =>
      key === 'REFRESH_TOKEN_TTL_SECONDS' ? 604800 : undefined,
    ),
  } as unknown as ConfigService<EnvironmentVariables, true>;

  return { service: new SessionService(prisma, configService), prisma, transaction, session };
}

describe('SessionService refresh-token lifecycle', () => {
  it('rotates a refresh token and stores only the replacement hash', async () => {
    const { service, prisma, transaction, session } = createHarness();

    const result = await service.rotate('old-refresh-token');

    expect(prisma.authSession.findUnique).toHaveBeenCalledWith({
      where: {
        refreshTokenHash: createHash('sha256')
          .update('old-refresh-token')
          .digest('base64url'),
      },
      include: { user: true },
    });
    expect(transaction.authSession.updateMany).toHaveBeenCalledWith({
      where: {
        id: session.id,
        revokedAt: null,
        expiresAt: { gt: expect.any(Date) },
      },
      data: {
        revokedAt: expect.any(Date),
        replacedAt: expect.any(Date),
      },
    });
    expect(transaction.authSession.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: user.id,
        familyId: session.familyId,
        refreshTokenHash: expect.any(String),
        expiresAt: expect.any(Date),
      }),
    });
    const createdSession =
      vi.mocked(transaction.authSession.create).mock.calls[0]?.[0];
    expect(createdSession?.data.refreshTokenHash).not.toBe(
      'old-refresh-token',
    );
    expect(result.user).toEqual(user);
    expect(result.refreshToken).not.toBe('old-refresh-token');
  });

  it('revokes a refresh token by its hash on logout', async () => {
    const { service, prisma } = createHarness();

    await service.revoke('refresh-token-to-revoke');

    expect(prisma.authSession.updateMany).toHaveBeenCalledWith({
      where: {
        refreshTokenHash: createHash('sha256')
          .update('refresh-token-to-revoke')
          .digest('base64url'),
        revokedAt: null,
      },
      data: { revokedAt: expect.any(Date) },
    });
  });
});
