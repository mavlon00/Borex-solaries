import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Resend } from 'resend';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { PrismaService } from '../database/prisma.service';
import { ApplianceModule } from './appliance.module';
import { CalculationModule } from './calculation.module';
import { ProjectModule } from './project.module';

interface AuthBody {
  accessToken: string;
  user: {
    id: string;
  };
}

interface RecordBody {
  id: string;
  localId: string;
  name: string;
  version: number;
}

describe.skipIf(!process.env.DATABASE_URL)(
  'authenticated persistence API',
  () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let jwtService: JwtService;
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
          ApplianceModule,
          ProjectModule,
          CalculationModule,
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
      jwtService = module.get(JwtService);
      const address = app.getHttpServer().address() as { port: number };
      baseUrl = `http://127.0.0.1:${address.port}/api/v1`;
    });

    beforeEach(async () => {
      await prisma.calculationSnapshot.deleteMany();
      await prisma.savedProject.deleteMany();
      await prisma.applianceConfiguration.deleteMany();
      await prisma.authSession.deleteMany();
      await prisma.user.deleteMany();
    });

    afterAll(async () => {
      if (app) {
        await app.close();
      }
    });

    it('isolates appliance CRUD by authenticated owner', async () => {
      const userA = await register('a@example.com');
      const userB = await register('b@example.com');
      const localId = '11111111-1111-4111-8111-111111111111';

      const createA = await request(
        '/appliances',
        'POST',
        userA.accessToken,
        applianceDto(localId, 'A appliance'),
      );
      expect(createA.status).toBe(201);
      const recordA = (await createA.json()) as RecordBody;

      const createB = await request(
        '/appliances',
        'POST',
        userB.accessToken,
        applianceDto(
          '22222222-2222-4222-8222-222222222222',
          'B appliance',
        ),
      );
      expect(createB.status).toBe(201);
      const recordB = (await createB.json()) as RecordBody;

      const listA = await request('/appliances', 'GET', userA.accessToken);
      const listABody = (await listA.json()) as RecordBody[];
      expect(listABody.map((record) => record.id)).toEqual([recordA.id]);

      const crossOwnerUpdate = await request(
        `/appliances/${recordB.id}`,
        'PATCH',
        userA.accessToken,
        { name: 'Unauthorized update' },
      );
      expect(crossOwnerUpdate.status).toBe(404);

      const updateA = await request(
        `/appliances/${recordA.id}`,
        'PATCH',
        userA.accessToken,
        { name: 'Updated appliance' },
      );
      expect(updateA.status).toBe(200);
      await expect(updateA.json()).resolves.toMatchObject({
        name: 'Updated appliance',
      });

      const duplicate = await request(
        '/appliances',
        'POST',
        userA.accessToken,
        applianceDto(localId, 'Updated through upsert'),
      );
      const duplicateBody = (await duplicate.json()) as RecordBody;
      expect(duplicateBody.id).toBe(recordA.id);
      expect(
        await prisma.applianceConfiguration.count({
          where: { userId: userA.user.id, localId },
        }),
      ).toBe(1);

      const deleteB = await request(
        `/appliances/${recordB.id}`,
        'DELETE',
        userA.accessToken,
      );
      expect(deleteB.status).toBe(404);

      const deleteA = await request(
        `/appliances/${recordA.id}`,
        'DELETE',
        userA.accessToken,
      );
      expect(deleteA.status).toBe(200);
    });

    it('isolates project CRUD and validates project data', async () => {
      const userA = await register('project-a@example.com');
      const userB = await register('project-b@example.com');
      const localId = '33333333-3333-4333-8333-333333333333';

      const createA = await request(
        '/projects',
        'POST',
        userA.accessToken,
        projectDto(localId, 'A project'),
      );
      expect(createA.status).toBe(201);
      const projectA = (await createA.json()) as RecordBody;

      const createB = await request(
        '/projects',
        'POST',
        userB.accessToken,
        projectDto(
          '44444444-4444-4444-8444-444444444444',
          'B project',
        ),
      );
      const projectB = (await createB.json()) as RecordBody;

      const listA = await request('/projects', 'GET', userA.accessToken);
      const listABody = (await listA.json()) as RecordBody[];
      expect(listABody.map((record) => record.id)).toEqual([projectA.id]);

      const crossOwner = await request(
        `/projects/${projectB.id}`,
        'PATCH',
        userA.accessToken,
        { name: 'Unauthorized', expectedVersion: 1 },
      );
      expect(crossOwner.status).toBe(404);

      const duplicate = await request(
        '/projects',
        'POST',
        userA.accessToken,
        projectDto(localId, 'Updated project', projectA.version),
      );
      const duplicateBody = (await duplicate.json()) as RecordBody;
      expect(duplicateBody.id).toBe(projectA.id);
      expect(duplicateBody.name).toBe('Updated project');
      expect(duplicateBody.version).toBe(projectA.version + 1);

      const secondSession = await login('project-a@example.com');
      const concurrent = await Promise.all([
        request(
          `/projects/${projectA.id}`,
          'PATCH',
          userA.accessToken,
          {
            name: 'Session A update',
            expectedVersion: duplicateBody.version,
          },
        ),
        request(
          `/projects/${projectA.id}`,
          'PATCH',
          secondSession.accessToken,
          {
            name: 'Session B update',
            expectedVersion: duplicateBody.version,
          },
        ),
      ]);
      expect(concurrent.map((response) => response.status).sort()).toEqual([
        200,
        409,
      ]);
      const concurrentWinner = (
        await Promise.all(
          concurrent.map(async (response) =>
            response.status === 200
              ? ((await response.json()) as RecordBody)
              : undefined,
          ),
        )
      ).find(Boolean);
      expect(concurrentWinner?.version).toBe(duplicateBody.version + 1);

      const stale = await request(
        `/projects/${projectA.id}`,
        'PATCH',
        userA.accessToken,
        { name: 'Stale update', expectedVersion: projectA.version },
      );
      expect(stale.status).toBe(409);

      const updated = await request(
        `/projects/${projectA.id}`,
        'PATCH',
        userA.accessToken,
        {
          name: 'Current update',
          expectedVersion: concurrentWinner!.version,
        },
      );
      expect(updated.status).toBe(200);
      await expect(updated.json()).resolves.toMatchObject({
        name: 'Current update',
        version: concurrentWinner!.version + 1,
      });

      const invalid = await request(
        '/projects',
        'POST',
        userA.accessToken,
        {
          localId: '55555555-5555-4555-8555-555555555555',
          name: '',
          connected: -1,
          daily: -1,
        },
      );
      expect(invalid.status).toBe(400);

      const deleteB = await request(
        `/projects/${projectB.id}`,
        'DELETE',
        userA.accessToken,
      );
      expect(deleteB.status).toBe(404);

      const deleteA = await request(
        `/projects/${projectA.id}`,
        'DELETE',
        userA.accessToken,
      );
      expect(deleteA.status).toBe(200);

      const missingA = await request(
        `/projects/${projectA.id}`,
        'GET',
        userA.accessToken,
      );
      expect(missingA.status).toBe(404);
    });

    it('stores server-computed calculation snapshots', async () => {
      const userA = await register('calc-a@example.com');
      const userB = await register('calc-b@example.com');
      const projectResponse = await request(
        '/projects',
        'POST',
        userA.accessToken,
        projectDto(
          '66666666-6666-4666-8666-666666666666',
          'Calculation project',
        ),
      );
      const project = (await projectResponse.json()) as RecordBody;

      const clientResult = await request(
        '/calculations',
        'POST',
        userA.accessToken,
        {
          projectId: project.id,
          name: 'Should reject client result',
          inputs: calculationInputs(),
          result: { connectedLoadW: 999 },
        },
      );
      expect(clientResult.status).toBe(400);

      const create = await request(
        '/calculations',
        'POST',
        userA.accessToken,
        {
          projectId: project.id,
          localId: '77777777-7777-4777-8777-777777777777',
          name: 'Server computed',
          inputs: calculationInputs(),
        },
      );
      expect(create.status).toBe(201);
      const snapshot = (await create.json()) as {
        id: string;
        result: {
          snapshotType: string;
          methodologyVersion: string;
          load: {
            connectedLoadW: number;
            dailyEnergyKwh: number;
          };
        };
      };
      expect(snapshot.result.snapshotType).toBe('stored-calculation');
      expect(snapshot.result.methodologyVersion).toBe('1.0.0');
      expect(snapshot.result.load.connectedLoadW).toBe(100);
      expect(snapshot.result.load.dailyEnergyKwh).toBe(0.1);

      const duplicateSnapshot = await request(
        '/calculations',
        'POST',
        userA.accessToken,
        {
          projectId: project.id,
          localId: '77777777-7777-4777-8777-777777777777',
          name: 'Retry of server computed',
          inputs: calculationInputs(),
        },
      );
      const duplicateSnapshotBody = (await duplicateSnapshot.json()) as {
        id: string;
        name: string;
      };
      expect(duplicateSnapshotBody.id).toBe(snapshot.id);
      expect(duplicateSnapshotBody.name).toBe('Retry of server computed');
      expect(
        await prisma.calculationSnapshot.count({
          where: {
            userId: userA.user.id,
            localId: '77777777-7777-4777-8777-777777777777',
          },
        }),
      ).toBe(1);

      const createB = await request(
        '/calculations',
        'POST',
        userB.accessToken,
        {
          localId: '88888888-8888-4888-8888-888888888888',
          name: 'B snapshot',
          inputs: calculationInputs(),
        },
      );
      const snapshotB = (await createB.json()) as { id: string };

      const listA = await request('/calculations', 'GET', userA.accessToken);
      const listABody = (await listA.json()) as { id: string }[];
      expect(listABody.map((record) => record.id)).toEqual([snapshot.id]);

      const crossOwner = await request(
        `/calculations/${snapshotB.id}`,
        'GET',
        userA.accessToken,
      );
      expect(crossOwner.status).toBe(404);

      const invalid = await request(
        '/calculations',
        'POST',
        userA.accessToken,
        {
          name: 'Invalid',
          inputs: {
            appliances: [
              {
                ...calculationInputs().appliances[0],
                quantity: 0,
              },
            ],
          },
        },
      );
      expect(invalid.status).toBe(400);
    });

    it('updates the authenticated profile', async () => {
      const user = await register('profile@example.com');
      const response = await request(
        '/auth/me',
        'PATCH',
        user.accessToken,
        { name: 'Updated Profile' },
      );
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        email: 'profile@example.com',
        name: 'Updated Profile',
      });
    });

    async function register(email: string): Promise<AuthBody> {
      const response = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'Test User',
          email,
          password: 'correct-horse-battery',
        }),
      });
      expect(response.status).toBe(201);
      const body = (await response.json()) as AuthBody;
      const payload = await jwtService.verifyAsync<{
        sub: string;
      }>(body.accessToken, {
        secret: 'test-access-secret-123456789012345678901234',
        issuer: 'borex-solaris',
        audience: 'borex-solaris-api',
      });
      expect(payload.sub).toBe(body.user.id);
      expect(
        await prisma.user.findUnique({ where: { id: body.user.id } }),
      ).toBeTruthy();
      return body;
    }

    async function login(email: string): Promise<AuthBody> {
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email,
          password: 'correct-horse-battery',
        }),
      });
      expect(response.status).toBe(200);
      return (await response.json()) as AuthBody;
    }

    async function request(
      path: string,
      method: string,
      accessToken: string,
      body?: Record<string, unknown>,
    ): Promise<Response> {
      return fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${accessToken}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    }

    function applianceDto(localId: string, name: string): Record<string, unknown> {
      return {
        localId,
        name,
        category: 'General',
        watts: 100,
        qty: 1,
        hours: 1,
        daytimeHours: 1,
        nighttimeHours: 0,
        period: 'Day',
        critical: true,
        surge: 1,
      };
    }

    function projectDto(
      localId: string,
      name: string,
      expectedVersion?: number,
    ): Record<string, unknown> {
      return {
        localId,
        name,
        connected: 100,
        daily: 0.1,
        ...(expectedVersion ? { expectedVersion } : {}),
      };
    }

    function calculationInputs(): {
      appliances: {
        id: string;
        name: string;
        quantity: number;
        unitWatts: number;
        daytimeHours: number;
        nighttimeHours: number;
        includedInScenario: boolean;
      }[];
    } {
      return {
        appliances: [
          {
            id: '99999999-9999-4999-8999-999999999999',
            name: 'Test appliance',
            quantity: 1,
            unitWatts: 100,
            daytimeHours: 1,
            nighttimeHours: 0,
            includedInScenario: true,
          },
        ],
      };
    }
  },
);
