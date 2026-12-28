import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import cookieParser from 'cookie-parser';
import { createHash } from 'node:crypto';
import { Resend } from 'resend';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { DatabaseModule } from '../database/database.module';
import { PrismaService } from '../database/prisma.service';
import { AuthModule } from './auth.module';
import { SessionService } from './session.service';

interface AuthResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    createdAt: string;
  };
}

describe.skipIf(!process.env.DATABASE_URL)(
  'authentication persistence and rotation',
  () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let sessionService: SessionService;
    let jwtService: JwtService;
    let baseUrl: string;

    beforeAll(async () => {
      const module = await Test.createTestingModule({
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
        ],
      })
        .overrideGuard(ThrottlerGuard)
        .useValue({ canActivate: () => true })
        .overrideProvider(Resend)
        .useValue({
          emails: {
            send: vi.fn(async () => ({
              data: { id: 'mock-email-id' },
              error: null,
            })),
          },
        })
        .compile();

      app = module.createNestApplication();
      app.use(cookieParser());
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
      sessionService = module.get(SessionService);
      jwtService = module.get(JwtService);
      const address = app.getHttpServer().address() as { port: number };
      baseUrl = `http://127.0.0.1:${address.port}/api/v1/auth`;
    });

    beforeEach(async () => {
      await prisma.authSession.deleteMany();
      await prisma.user.deleteMany();
    });

    afterAll(async () => {
      await app.close();
    });

    it('registers, rejects duplicate email, and persists the user', async () => {
      const registration = await post('/register', {
        name: 'Test User',
        email: 'USER@example.com',
        password: 'correct-horse-battery',
      });
      expect(registration.status).toBe(201);
      const body = (await registration.json()) as AuthResponse;
      expect(body.accessToken).toBeTruthy();
      expect(body.user.email).toBe('user@example.com');
      expect(body).not.toHaveProperty('passwordHash');

      const persistedUser = await prisma.user.findUnique({
        where: { email: 'user@example.com' },
      });
      expect(persistedUser?.name).toBe('Test User');
      expect(persistedUser?.passwordHash).not.toBe('correct-horse-battery');

      const duplicate = await post('/register', {
        name: 'Other User',
        email: 'user@example.com',
        password: 'correct-horse-battery',
      });
      expect(duplicate.status).toBe(409);
      await expect(duplicate.json()).resolves.toMatchObject({
        message: 'An account with this email already exists',
      });

      const whitespaceAndCapital = await post('/register', {
        name: 'Other User',
        email: '  USER@EXAMPLE.COM  ',
        password: 'correct-horse-battery',
      });
      expect(whitespaceAndCapital.status).toBe(409);
    });

    it('rolls back registration when session creation fails', async () => {
      const sessionFailure = vi
        .spyOn(sessionService, 'createForTransaction')
        .mockRejectedValueOnce(new Error('session creation failed'));

      const response = await post('/register', {
        name: 'Rollback User',
        email: 'rollback@example.com',
        password: 'correct-horse-battery',
      });

      expect(response.status).toBe(500);
      await expect(
        prisma.user.findUnique({
          where: { normalizedEmail: 'rollback@example.com' },
        }),
      ).resolves.toBeNull();

      sessionFailure.mockRestore();
    });

    it('rejects concurrent duplicate registration requests', async () => {
      const [first, second] = await Promise.all([
        post('/register', {
          name: 'Concurrent One',
          email: 'concurrent@example.com',
          password: 'correct-horse-battery',
        }),
        post('/register', {
          name: 'Concurrent Two',
          email: ' CONCURRENT@example.com ',
          password: 'correct-horse-battery',
        }),
      ]);
      expect([first.status, second.status].sort()).toEqual([201, 409]);

      const count = await prisma.user.count({
        where: { normalizedEmail: 'concurrent@example.com' },
      });
      expect(count).toBe(1);
    });

    it('logs in, rejects incorrect passwords, and protects profile access', async () => {
      await post('/register', {
        name: 'Login User',
        email: 'login@example.com',
        password: 'correct-horse-battery',
      });

      const login = await post('/login', {
        email: 'LOGIN@example.com',
        password: 'correct-horse-battery',
      });
      expect(login.status).toBe(200);
      const loginBody = (await login.json()) as AuthResponse;

      const profile = await fetch(`${baseUrl}/me`, {
        headers: {
          authorization: `Bearer ${loginBody.accessToken}`,
        },
      });
      expect(profile.status).toBe(200);

      const incorrect = await post('/login', {
        email: 'login@example.com',
        password: 'wrong-password-123',
      });
      expect(incorrect.status).toBe(401);
      await expect(incorrect.json()).resolves.toMatchObject({
        message: 'Invalid email or password',
      });
    });

    it('rejects expired access tokens', async () => {
      const expiredToken = await jwtService.signAsync(
        {
          sub: '00000000-0000-0000-0000-000000000000',
          email: 'expired@example.com',
        },
        {
          secret: 'test-access-secret-123456789012345678901234',
          expiresIn: -1,
          issuer: 'borex-solaris',
          audience: 'borex-solaris-api',
        },
      );

      const response = await fetch(`${baseUrl}/me`, {
        headers: {
          authorization: `Bearer ${expiredToken}`,
        },
      });
      expect(response.status).toBe(401);
    });

    it('rotates refresh tokens and detects reuse', async () => {
      const registration = await post('/register', {
        name: 'Rotation User',
        email: 'rotation@example.com',
        password: 'correct-horse-battery',
      });
      const oldCookie = getCookie(registration);

      const firstRefresh = await post('/refresh', undefined, oldCookie);
      expect(firstRefresh.status).toBe(200);
      const newCookie = getCookie(firstRefresh);
      expect(newCookie).not.toBe(oldCookie);

      const reused = await post('/refresh', undefined, oldCookie);
      expect(reused.status).toBe(401);

      const revokedNew = await post('/refresh', undefined, newCookie);
      expect(revokedNew.status).toBe(401);

      const sessions = await prisma.authSession.findMany({
        where: { user: { email: 'rotation@example.com' } },
      });
      expect(sessions.every((session) => session.revokedAt)).toBe(true);
    });

    it('logs out and revokes the refresh session', async () => {
      const registration = await post('/register', {
        name: 'Logout User',
        email: 'logout@example.com',
        password: 'correct-horse-battery',
      });
      const cookie = getCookie(registration);

      const logout = await post('/logout', undefined, cookie);
      expect(logout.status).toBe(200);
      expect(logout.headers.get('set-cookie')).toContain('Expires=Thu, 01 Jan 1970');

      const refresh = await post('/refresh', undefined, cookie);
      expect(refresh.status).toBe(401);

      const session = await prisma.authSession.findFirst({
        where: { user: { email: 'logout@example.com' } },
      });
      expect(session?.revokedAt).toBeInstanceOf(Date);
    });

    it('resets a password with a single-use token and rejects reuse', async () => {
      await post('/register', {
        name: 'Reset User',
        email: 'reset@example.com',
        password: 'correct-horse-battery',
      });
      const user = await prisma.user.findUniqueOrThrow({
        where: { normalizedEmail: 'reset@example.com' },
      });
      const rawToken = 'phase5-reset-token-12345678901234567890';
      const tokenHash = createHash('sha256')
        .update(rawToken)
        .digest('base64url');
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 60_000),
        },
      });

      const reset = await post('/reset-password', {
        token: rawToken,
        password: 'new-correct-horse-battery',
      });
      expect(reset.status).toBe(200);

      const oldLogin = await post('/login', {
        email: 'reset@example.com',
        password: 'correct-horse-battery',
      });
      expect(oldLogin.status).toBe(401);
      const newLogin = await post('/login', {
        email: 'reset@example.com',
        password: 'new-correct-horse-battery',
      });
      expect(newLogin.status).toBe(200);

      const reused = await post('/reset-password', {
        token: rawToken,
        password: 'another-correct-horse-battery',
      });
      expect(reused.status).toBe(400);
    });

    it('rejects expired password reset tokens', async () => {
      await post('/register', {
        name: 'Expired Reset User',
        email: 'expired-reset@example.com',
        password: 'correct-horse-battery',
      });
      const user = await prisma.user.findUniqueOrThrow({
        where: { normalizedEmail: 'expired-reset@example.com' },
      });
      const rawToken = 'expired-reset-token-12345678901234567890';
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: createHash('sha256')
            .update(rawToken)
            .digest('base64url'),
          expiresAt: new Date(Date.now() - 1_000),
        },
      });

      const reset = await post('/reset-password', {
        token: rawToken,
        password: 'new-correct-horse-battery',
      });
      expect(reset.status).toBe(400);
    });

    async function post(
      path: string,
      body?: Record<string, unknown>,
      cookie?: string,
    ): Promise<Response> {
      return fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(cookie ? { cookie } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    }

    function getCookie(response: Response): string {
      const setCookie = response.headers.get('set-cookie');
      if (!setCookie) {
        throw new Error('Expected refresh cookie');
      }
      const cookie = setCookie.split(';')[0];
      if (!cookie) {
        throw new Error('Expected refresh cookie');
      }
      return cookie;
    }
  },
);
