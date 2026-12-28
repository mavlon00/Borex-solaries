import { createHash } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../database/prisma.service';
import { EnvironmentVariables } from '../config/environment';
import { AuthService } from './auth.service';
import { EmailService } from './email.service';
import { PasswordService } from './password.service';
import { SessionService } from './session.service';
import { TokenService } from './token.service';

describe('password reset security', () => {
  it('stores only a hash and sends a single-use reset link', async () => {
    const create = vi.fn(async (_data: unknown) => ({ id: 'reset-id' }));
    const sendPasswordReset = vi.fn(
      async (_email: string, _url: string) => undefined,
    );
    const prisma = {
      user: {
        findUnique: vi.fn(async () => ({ id: 'user-id' })),
      },
      passwordResetToken: {
        updateMany: vi.fn(async () => ({ count: 1 })),
        create,
      },
    };
    const email = {
      isConfigured: vi.fn(() => true),
      sendPasswordReset,
    };
    const config = {
      get: vi.fn(() => 'https://app.example.com/reset-password'),
    };
    const service = new AuthService(
      prisma as unknown as PrismaService,
      {} as PasswordService,
      {} as SessionService,
      {} as TokenService,
      email as unknown as EmailService,
      config as unknown as ConfigService<EnvironmentVariables, true>,
    );

    await service.requestPasswordReset('USER@example.com');

    const createArgument = create.mock.calls[0]?.[0] as {
      data: {
        tokenHash: string;
        expiresAt: Date;
      };
    };
    const stored = createArgument.data;
    const resetUrl = sendPasswordReset.mock.calls[0]?.[1] as string;
    const rawToken = new URL(resetUrl).searchParams.get('token');
    expect(rawToken).toBeTruthy();
    expect(stored.tokenHash).toBe(
      createHash('sha256').update(rawToken!).digest('base64url'),
    );
    expect(stored.tokenHash).not.toBe(rawToken);
    expect(stored.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('consumes the token, changes the password, and revokes sessions', async () => {
    const updateMany = vi.fn(async () => ({ count: 1 }));
    const revokeSessions = vi.fn(async () => ({ count: 1 }));
    const prisma = {
      passwordResetToken: {
        findUnique: vi.fn(async () => ({
          id: 'reset-id',
          userId: 'user-id',
          expiresAt: new Date(Date.now() + 60_000),
          usedAt: null,
        })),
        updateMany,
      },
      user: {
        update: vi.fn(async () => ({ id: 'user-id' })),
      },
      authSession: {
        updateMany: revokeSessions,
      },
      $transaction: vi.fn(
        async (
          callback: (transaction: typeof prisma) => Promise<unknown>,
        ) => callback(prisma),
      ),
    };
    const passwordService = {
      hash: vi.fn(async () => 'new-password-hash'),
    };
    const service = new AuthService(
      prisma as unknown as PrismaService,
      passwordService as unknown as PasswordService,
      {} as SessionService,
      {} as TokenService,
      {} as EmailService,
      {} as ConfigService<EnvironmentVariables, true>,
    );

    await service.resetPassword('raw-reset-token', 'correct-horse-battery');

    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'reset-id',
          usedAt: null,
        }),
      }),
    );
    expect(passwordService.hash).toHaveBeenCalledWith(
      'correct-horse-battery',
    );
    expect(revokeSessions).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: 'user-id',
          revokedAt: null,
        }),
      }),
    );
  });
});
