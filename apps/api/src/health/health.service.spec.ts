import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../database/prisma.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('reports a healthy database connection', async () => {
    const prisma = {
      checkConnection: vi.fn().mockResolvedValue(undefined),
    };
    const module = await Test.createTestingModule({
      providers: [
        HealthService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();
    const service = module.get(HealthService);

    await expect(service.check()).resolves.toEqual({
      status: 'ok',
      timestamp: expect.any(String),
      database: {
        status: 'ok',
      },
    });
    expect(prisma.checkConnection).toHaveBeenCalledOnce();
  });

  it('surfaces database connection failures', async () => {
    const prisma = {
      checkConnection: vi
        .fn()
        .mockRejectedValue(new Error('database unavailable')),
    };
    const module = await Test.createTestingModule({
      providers: [
        HealthService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();
    const service = module.get(HealthService);

    await expect(service.check()).rejects.toThrow('database unavailable');
  });
});
