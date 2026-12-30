import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';

import { EnvironmentVariables } from '../config/environment';
import { PrismaService } from '../database/prisma.service';
import { EmailService } from './email.service';
import { PasswordService } from './password.service';
import { SessionService } from './session.service';
import { TokenService } from './token.service';
import { AuthService } from './auth.service';

const user = {
  id: 'user-id',
  email: 'user@example.com',
  name: 'Test User',
  createdAt: new Date('2026-01-01T00:00:00Z'),
};

function createHarness() {
  const transaction = {
    user: { create: vi.fn(async () => user) },
    emailVerificationToken: {
      create: vi.fn(async () => ({ id: 'verification-id' })),
    },
  };
  const prisma = {
    $transaction: vi.fn(
      async (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    ),
    user: {
      findUnique: vi.fn(async () => ({
        ...user,
        passwordHash: 'argon-password-hash',
      })),
    },
  } as unknown as PrismaService;
  const passwordService = {
    hash: vi.fn(async () => 'argon-password-hash'),
    verify: vi.fn(async () => true),
    verifyDummy: vi.fn(async () => false),
  } as unknown as PasswordService;
  const sessionService = {
    createForTransaction: vi.fn(async () => ({
      refreshToken: 'opaque-refresh-token',
      expiresAt: new Date(Date.now() + 60_000),
      familyId: 'session-family',
    })),
    create: vi.fn(async () => ({
      refreshToken: 'opaque-refresh-token',
      expiresAt: new Date(Date.now() + 60_000),
      familyId: 'session-family',
    })),
  } as unknown as SessionService;
  const tokenService = {
    signAccessToken: vi.fn(async () => 'opaque-access-token'),
  } as unknown as TokenService;
  const emailService = {
    sendVerification: vi.fn(async () => undefined),
  } as unknown as EmailService;
  const configService = {
    get: vi.fn((key: keyof EnvironmentVariables) =>
      key === 'PASSWORD_RESET_URL'
        ? 'https://app.borexsolaris.com/reset-password'
        : undefined,
    ),
  } as unknown as ConfigService<EnvironmentVariables, true>;
  const service = new AuthService(
    prisma,
    passwordService,
    sessionService,
    tokenService,
    emailService,
    configService,
  );

  return {
    service,
    prisma,
    transaction,
    passwordService,
    sessionService,
    emailService,
  };
}

describe('AuthService email authentication', () => {
  it('registers a normalized email with a password hash and verification record', async () => {
    const { service, transaction, passwordService, emailService } =
      createHarness();

    const result = await service.register({
      name: ' Test User ',
      email: ' USER@EXAMPLE.COM ',
      password: 'correct-horse-battery',
    });

    expect(result).toMatchObject({
      accessToken: 'opaque-access-token',
      refreshToken: 'opaque-refresh-token',
      user,
    });
    expect(passwordService.hash).toHaveBeenCalledWith(
      'correct-horse-battery',
    );
    expect(transaction.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: 'user@example.com',
        normalizedEmail: 'user@example.com',
        name: 'Test User',
        passwordHash: 'argon-password-hash',
      }),
      select: expect.any(Object),
    });
    expect(transaction.emailVerificationToken.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: user.id,
        tokenHash: expect.any(String),
        expiresAt: expect.any(Date),
      }),
      select: { id: true },
    });
    expect(emailService.sendVerification).toHaveBeenCalledOnce();
    const verificationUrl = new URL(
      String(vi.mocked(emailService.sendVerification).mock.calls[0]?.[2]),
    );
    expect(verificationUrl.origin).toBe('https://app.borexsolaris.com');
    expect(verificationUrl.pathname).toBe('/reset-password');
    expect(
      new URLSearchParams(verificationUrl.hash.slice(1)).has(
        'verifyEmailToken',
      ),
    ).toBe(true);
  });

  it('logs in with a verified password and returns the public user shape', async () => {
    const { service, prisma, passwordService } = createHarness();

    const result = await service.login({
      email: 'USER@EXAMPLE.COM',
      password: 'correct-horse-battery',
    });

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { normalizedEmail: 'user@example.com' },
      select: expect.objectContaining({ passwordHash: true }),
    });
    expect(passwordService.verify).toHaveBeenCalledWith(
      'correct-horse-battery',
      'argon-password-hash',
    );
    expect(result).toMatchObject({
      accessToken: 'opaque-access-token',
      refreshToken: 'opaque-refresh-token',
      user,
    });
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('rejects an incorrect password and does not create a session', async () => {
    const { service, passwordService, sessionService } = createHarness();
    vi.mocked(passwordService.verify).mockResolvedValueOnce(false);

    await expect(
      service.login({
        email: 'user@example.com',
        password: 'incorrect-password',
      }),
    ).rejects.toMatchObject({
      status: 401,
      message: 'Invalid email or password',
    });
    expect(sessionService.create).not.toHaveBeenCalled();
  });

  it('maps duplicate registration and exposes no Prisma details', async () => {
    const { service, prisma } = createHarness();
    vi.mocked(prisma.$transaction).mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('duplicate detail', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(
      service.register({
        name: 'Test User',
        email: 'user@example.com',
        password: 'correct-horse-battery',
      }),
    ).rejects.toMatchObject({
      status: 409,
      message: 'An account with this email already exists',
    });
  });

  it('propagates database lookup failures from email login', async () => {
    const { service, prisma } = createHarness();
    vi.mocked(prisma.user.findUnique).mockRejectedValueOnce(
      Object.assign(new Error('database detail'), { code: 'P2021' }),
    );

    await expect(
      service.login({
        email: 'user@example.com',
        password: 'correct-horse-battery',
      }),
    ).rejects.toMatchObject({ code: 'P2021' });
  });
});
