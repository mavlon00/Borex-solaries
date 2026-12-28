import { createHash } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../database/prisma.service';
import { EnvironmentVariables } from '../config/environment';
import { AuthService } from './auth.service';
import { EmailService } from './email.service';
import { PasswordService } from './password.service';
import { SessionService } from './session.service';
import { TokenService } from './token.service';
import { RegisterDto } from './dtos/register.dto';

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
      $transaction: vi.fn(
        async (
          callback: (transaction: typeof prisma) => Promise<unknown>,
        ) => callback(prisma),
      ),
    };
    const email = { isConfigured: vi.fn(() => true), sendPasswordReset };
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
    const rawToken = new URLSearchParams(new URL(resetUrl).hash.slice(1)).get(
      'token',
    );
    expect(rawToken).toBeTruthy();
    expect(stored.tokenHash).toBe(
      createHash('sha256').update(rawToken!).digest('base64url'),
    );
    expect(stored.tokenHash).not.toBe(rawToken);
    expect(stored.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('keeps existing reset links usable when email delivery fails', async () => {
    const revokeOlderTokens = vi.fn(async () => ({ count: 1 }));
    const prisma = {
      user: {
        findUnique: vi.fn(async () => ({ id: 'user-id' })),
      },
      passwordResetToken: {
        create: vi.fn(async () => ({ id: 'new-reset-id' })),
        updateMany: revokeOlderTokens,
      },
      $transaction: vi.fn(
        async (
          callback: (transaction: typeof prisma) => Promise<unknown>,
        ) => callback(prisma),
      ),
    };
    const email = {
      isConfigured: vi.fn(() => true),
      sendPasswordReset: vi.fn(async () => {
        throw new ServiceUnavailableException('Email delivery failed');
      }),
    };
    const service = new AuthService(
      prisma as unknown as PrismaService,
      {} as PasswordService,
      {} as SessionService,
      {} as TokenService,
      email as unknown as EmailService,
      {
        get: vi.fn(() => 'https://app.example.com/reset-password'),
      } as unknown as ConfigService<EnvironmentVariables, true>,
    );

    await expect(
      service.requestPasswordReset('USER@example.com'),
    ).resolves.toEqual({ status: 'ok' });
    expect(revokeOlderTokens).not.toHaveBeenCalled();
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
        update: vi.fn(async () => ({
          email: 'user@example.com',
          name: 'Test User',
        })),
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
      {
        sendPasswordChanged: vi.fn(async () => undefined),
      } as unknown as EmailService,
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

  it('stores a hashed verification token and sends its one-time link', async () => {
    const createToken = vi.fn(async (_data: unknown) => ({ id: 'verification-id' }));
    const transaction = {
      user: {
        create: vi.fn(async () => ({
          id: 'user-id',
          email: 'user@example.com',
          name: 'Test User',
          createdAt: new Date(),
        })),
      },
      emailVerificationToken: { create: createToken },
    };
    const prisma = {
      $transaction: vi.fn(
        async (
          callback: (tx: typeof transaction) => Promise<unknown>,
        ) => callback(transaction),
      ),
    };
    const email = {
      sendVerification: vi.fn(
        async (
          _email: string,
          _name: string,
          _url: string,
          _idempotencyKey: string,
        ) => undefined,
      ),
    };
    const service = new AuthService(
      prisma as unknown as PrismaService,
      { hash: vi.fn(async () => 'password-hash') } as unknown as PasswordService,
      {
        createForTransaction: vi.fn(async () => ({ refreshToken: 'refresh-token' })),
      } as unknown as SessionService,
      {
        signAccessToken: vi.fn(async () => 'access-token'),
      } as unknown as TokenService,
      email as unknown as EmailService,
      {
        get: vi.fn(() => 'https://app.example.com/reset-password'),
      } as unknown as ConfigService<EnvironmentVariables, true>,
    );

    await service.register({
      name: 'Test User',
      email: 'USER@example.com',
      password: 'correct-horse-battery',
    } as RegisterDto);

    const createArgument = createToken.mock.calls[0]?.[0] as {
      data: { tokenHash: string; expiresAt: Date };
    };
    const verificationUrl = email.sendVerification.mock.calls[0]?.[2] as string;
    const rawToken = new URLSearchParams(
      new URL(verificationUrl).hash.slice(1),
    ).get('verifyEmailToken');
    expect(rawToken).toBeTruthy();
    expect(createArgument.data.tokenHash).toBe(
      createHash('sha256').update(rawToken!).digest('base64url'),
    );
    expect(createArgument.data.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('consumes a valid verification token and marks the account verified', async () => {
    const updateMany = vi.fn(async () => ({ count: 1 }));
    const updateUser = vi.fn(async () => ({ id: 'user-id' }));
    const transaction = {
      emailVerificationToken: { updateMany },
      user: { update: updateUser },
    };
    const prisma = {
      emailVerificationToken: {
        findUnique: vi.fn(async () => ({
          id: 'verification-id',
          userId: 'user-id',
          expiresAt: new Date(Date.now() + 60_000),
          usedAt: null,
          user: { emailVerifiedAt: null },
        })),
      },
      $transaction: vi.fn(
        async (
          callback: (tx: typeof transaction) => Promise<unknown>,
        ) => callback(transaction),
      ),
    };
    const service = new AuthService(
      prisma as unknown as PrismaService,
      {} as PasswordService,
      {} as SessionService,
      {} as TokenService,
      {} as EmailService,
      {} as ConfigService<EnvironmentVariables, true>,
    );

    await service.verifyEmail('valid-verification-token');

    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'verification-id',
          usedAt: null,
        }),
      }),
    );
    expect(updateUser).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-id' },
        data: expect.objectContaining({ emailVerifiedAt: expect.any(Date) }),
      }),
    );
  });

  it('treats a consumed verification link as a safe retry', async () => {
    const transaction = {
      emailVerificationToken: { updateMany: vi.fn() },
      user: { update: vi.fn(), findUnique: vi.fn() },
    };
    const prisma = {
      emailVerificationToken: {
        findUnique: vi.fn(async () => ({
          id: 'verification-id',
          userId: 'user-id',
          expiresAt: new Date(Date.now() - 1_000),
          usedAt: new Date(Date.now() - 2_000),
          user: { emailVerifiedAt: new Date(Date.now() - 2_000) },
        })),
      },
      $transaction: vi.fn(),
    };
    const service = new AuthService(
      prisma as unknown as PrismaService,
      {} as PasswordService,
      {} as SessionService,
      {} as TokenService,
      {} as EmailService,
      {} as ConfigService<EnvironmentVariables, true>,
    );

    await expect(service.verifyEmail('previously-used-token')).resolves.toEqual({
      status: 'ok',
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('preserves existing verification links when a resend fails', async () => {
    const revokeOlderTokens = vi.fn(async () => ({ count: 1 }));
    const transaction = {
      emailVerificationToken: {
        create: vi.fn(async () => ({ id: 'new-verification-id' })),
      },
    };
    const prisma = {
      user: {
        findUnique: vi.fn(async () => ({
          id: 'user-id',
          email: 'user@example.com',
          name: 'Test User',
          emailVerifiedAt: null,
        })),
      },
      emailVerificationToken: { updateMany: revokeOlderTokens },
      $transaction: vi.fn(
        async (
          callback: (tx: typeof transaction) => Promise<unknown>,
        ) => callback(transaction),
      ),
    };
    const email = {
      sendVerification: vi.fn(async () => {
        throw new ServiceUnavailableException('Email delivery failed');
      }),
    };
    const service = new AuthService(
      prisma as unknown as PrismaService,
      {} as PasswordService,
      {} as SessionService,
      {} as TokenService,
      email as unknown as EmailService,
      {
        get: vi.fn(() => 'https://app.example.com'),
      } as unknown as ConfigService<EnvironmentVariables, true>,
    );

    await expect(
      service.resendVerificationEmail('user@example.com'),
    ).resolves.toEqual({ status: 'ok' });
    expect(revokeOlderTokens).not.toHaveBeenCalled();
  });
});
