import { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EnvironmentVariables } from '../config/environment';
import { PrismaService } from '../database/prisma.service';
import { SessionService } from './session.service';
import { TokenService } from './token.service';
import { GoogleAuthService } from './google-auth.service';

vi.mock('google-auth-library', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('google-auth-library')>();

  class TestOAuth2Client {
    private readonly clientId: string;
    private readonly redirectUri: string;

    constructor(options: unknown) {
      if (
        typeof options !== 'object' ||
        options === null ||
        !('clientId' in options) ||
        typeof options.clientId !== 'string' ||
        !('redirectUri' in options) ||
        typeof options.redirectUri !== 'string'
      ) {
        throw new Error('Expected Google OAuth client configuration');
      }
      this.clientId = options.clientId;
      this.redirectUri = options.redirectUri;
    }

    generateAuthUrl(options: Record<string, unknown>): string {
      const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      url.searchParams.set('client_id', this.clientId);
      url.searchParams.set(
        'redirect_uri',
        typeof options.redirect_uri === 'string'
          ? options.redirect_uri
          : this.redirectUri,
      );
      for (const [key, value] of Object.entries(options)) {
        url.searchParams.set(
          key,
          Array.isArray(value) ? value.join(' ') : String(value),
        );
      }
      return url.toString();
    }

    async getToken() {
      return {
        tokens: { id_token: 'google-id-token' },
        res: null,
      };
    }

    async verifyIdToken() {
      return {
        getPayload: () => ({
          iss: 'https://accounts.google.com',
          sub: 'google-subject',
          email: 'new-user@example.com',
          email_verified: true,
          name: 'New User',
          aud: 'google-client-id',
          iat: 1,
          exp: 2,
        }),
      };
    }
  }

  return { ...actual, OAuth2Client: TestOAuth2Client };
});

const callbackUrl =
  'https://api.borexsolaris.com/api/v1/auth/google/callback';
const googleConfig = {
  GOOGLE_CLIENT_ID: 'google-client-id',
  GOOGLE_CLIENT_SECRET: 'google-client-secret',
  GOOGLE_CALLBACK_URL: callbackUrl,
} satisfies Partial<EnvironmentVariables>;

const googlePayload = {
  iss: 'https://accounts.google.com',
  sub: 'google-subject',
  email: 'new-user@example.com',
  email_verified: true,
  name: 'New User',
  aud: googleConfig.GOOGLE_CLIENT_ID,
  iat: 1,
  exp: 2,
};

function createHarness(
  configValues: Partial<EnvironmentVariables> = googleConfig,
) {
  const state = {
    stateHash: 'hashed-state',
    codeVerifier: 'stored-code-verifier',
    redirectUri: callbackUrl,
    expiresAt: new Date(Date.now() + 60_000),
    consumedAt: null as Date | null,
  };
  const user = {
    id: 'user-id',
    email: googlePayload.email,
    name: googlePayload.name,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  };
  const transaction = {
    user: { create: vi.fn(async () => user) },
    oAuthIdentity: { create: vi.fn(async () => ({})) },
  };
  type TransactionMock = {
    user: { create: (args: never) => Promise<unknown> };
    oAuthIdentity: { create: (args: never) => Promise<unknown> };
  };
  const prisma = {
    oAuthState: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        ...data,
      })),
      findUnique: vi.fn(async () => state),
      updateMany: vi.fn(async () => ({ count: 1 })),
    },
    oAuthIdentity: {
      findUnique: vi.fn(async () => null as unknown),
    },
    user: {
      findUnique: vi.fn(async () => null as unknown),
    },
    $transaction: vi.fn(
      async (callback: (tx: TransactionMock) => Promise<unknown>) =>
        callback(transaction),
    ),
  };
  const configService = {
    get: vi.fn((key: keyof EnvironmentVariables) => configValues[key]),
  } as unknown as ConfigService<EnvironmentVariables, true>;
  const sessionService = {
    create: vi.fn(async () => ({
      refreshToken: 'opaque-refresh-token',
      expiresAt: new Date(Date.now() + 60_000),
      familyId: 'session-family',
    })),
  } as unknown as SessionService;
  const tokenService = {
    signAccessToken: vi.fn(async () => 'opaque-access-token'),
  } as unknown as TokenService;
  const service = new GoogleAuthService(
    prisma as unknown as PrismaService,
    sessionService,
    tokenService,
    configService,
  );

  return { service, prisma, transaction, user, state };
}

describe('GoogleAuthService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects OAuth initiation cleanly when configuration is missing', async () => {
    const { service, prisma } = createHarness({});

    await expect(service.createAuthorizationUrl()).rejects.toMatchObject({
      status: 503,
      message: 'Google authentication is not configured',
    });
    expect(prisma.oAuthState.create).not.toHaveBeenCalled();
  });

  it('persists one-use OAuth state and creates a PKCE authorization URL', async () => {
    const { service, prisma } = createHarness();

    const authorizationUrl = new URL(await service.createAuthorizationUrl());
    const state = authorizationUrl.searchParams.get('state');

    expect(authorizationUrl.origin).toBe('https://accounts.google.com');
    expect(authorizationUrl.searchParams.get('client_id')).toBe(
      googleConfig.GOOGLE_CLIENT_ID,
    );
    expect(authorizationUrl.searchParams.get('redirect_uri')).toBe(callbackUrl);
    expect(authorizationUrl.searchParams.get('scope')).toBe(
      'openid email profile',
    );
    expect(authorizationUrl.searchParams.get('code_challenge_method')).toBe(
      'S256',
    );
    expect(authorizationUrl.searchParams.get('code_challenge')).toBeTruthy();
    expect(state).toBeTruthy();
    expect(prisma.oAuthState.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        redirectUri: callbackUrl,
        codeVerifier: expect.any(String),
        stateHash: expect.any(String),
        expiresAt: expect.any(Date),
      }),
    });
    expect(prisma.oAuthState.create.mock.calls[0]?.[0].data.stateHash).not.toBe(
      state,
    );
  });

  it('logs in an existing Google identity after validating state and ID token', async () => {
    const { service, prisma, user } = createHarness();
    prisma.oAuthIdentity.findUnique.mockResolvedValue({
      user,
    } as never);
    const result = await service.completeAuthorization('oauth-code', 'state');

    expect(prisma.oAuthState.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          consumedAt: null,
          expiresAt: expect.objectContaining({ gt: expect.any(Date) }),
        }),
      }),
    );
    expect(prisma.oAuthState.findUnique).toHaveBeenCalledWith({
      where: { stateHash: expect.any(String) },
    });
    expect(result).toMatchObject({
      accessToken: 'opaque-access-token',
      refreshToken: 'opaque-refresh-token',
      user,
    });
  });

  it('creates an account and identity for a new verified Google email', async () => {
    const { service, prisma, transaction, user } = createHarness();
    const result = await service.completeAuthorization('oauth-code', 'state');

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { normalizedEmail: 'new-user@example.com' },
      select: { id: true },
    });
    expect(transaction.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: 'new-user@example.com',
        normalizedEmail: 'new-user@example.com',
        passwordHash: null,
        emailVerifiedAt: expect.any(Date),
      }),
      select: expect.any(Object),
    });
    expect(transaction.oAuthIdentity.create).toHaveBeenCalledWith({
      data: {
        userId: user.id,
        provider: 'google',
        providerSubject: 'google-subject',
        email: 'new-user@example.com',
      },
    });
    expect(result.user).toEqual(user);
  });

  it('does not link Google to an existing email account implicitly', async () => {
    const { service, prisma } = createHarness();
    prisma.user.findUnique.mockResolvedValue({ id: 'password-user' } as never);

    await expect(
      service.completeAuthorization('oauth-code', 'state'),
    ).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('Sign in with email'),
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('propagates OAuth-state persistence failures for safe server-side reporting', async () => {
    const { service, prisma } = createHarness();
    prisma.oAuthState.create.mockRejectedValueOnce(
      Object.assign(new Error('database detail'), { code: 'P2021' }),
    );

    await expect(service.createAuthorizationUrl()).rejects.toMatchObject({
      code: 'P2021',
    });
  });
});
