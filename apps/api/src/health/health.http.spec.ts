import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { EngineeringAdminGuard } from '../engineering/admin.guard';
import { PrismaService } from '../database/prisma.service';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('GET /api/v1/health', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        HealthService,
        {
          provide: PrismaService,
          useValue: {
            checkConnection: vi.fn().mockResolvedValue(undefined),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => false })
      .overrideGuard(EngineeringAdminGuard)
      .useValue({ canActivate: () => false })
      .compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
    await app.listen(0, '127.0.0.1');
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns the health response', async () => {
    const address = app.getHttpServer().address() as { port: number };
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/health`,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: 'ok',
      timestamp: expect.any(String),
      database: {
        status: 'ok',
      },
    });

    const liveRes = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/health/live`,
    );
    expect(liveRes.status).toBe(200);
    await expect(liveRes.json()).resolves.toMatchObject({
      status: 'ok',
      uptimeSeconds: expect.any(Number),
    });

    const readyRes = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/health/ready`,
    );
    expect(readyRes.status).toBe(200);

    const metricsRes = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/health/metrics`,
    );
    expect(metricsRes.status).toBe(403);
  });
});
