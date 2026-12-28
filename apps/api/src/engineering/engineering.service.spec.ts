import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../database/prisma.service';
import { EngineeringService } from './engineering.service';
import { SolarProviderService } from './solar-provider';
import { EngineeringCatalogueService } from './catalogue.service';

const dto = {
  localId: '11111111-1111-4111-8111-111111111111',
  name: 'Engineering result',
  appliances: [
    {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Synthetic load',
      quantity: 1,
      unitWatts: 1000,
      daytimeHours: 3,
      nighttimeHours: 2,
      powerFactor: 0.9,
      startingMultiplier: 1,
      startingDurationSeconds: 1,
      includedInScenario: true,
    },
  ],
  assumptions: {
    backupDurationHours: 5,
    batteryNominalVoltageV: 48,
    inverterEfficiency: 0.9,
    outputDeratingFactor: 0.8,
    batteryDepthOfDischarge: 0.8,
    batteryDischargeEfficiency: 0.95,
    batteryChargingEfficiency: 0.9,
    pvSideEfficiency: 0.85,
    wiringEfficiency: 0.98,
  },
};

describe('EngineeringService', () => {
  it('persists an authoritative result with a controlled unavailable provider', async () => {
    const create = vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'engineering-id',
      userId: 'user-id',
      projectId: null,
      localId: dto.localId,
      name: dto.name,
      inputs: data.inputs,
      result: data.result,
      methodologyVersion: '3.0.0-draft',
      catalogueVersion: 'phase3-empty-1',
      solarResourceReference: null,
      status: 'unavailable',
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    const prisma = {
      engineeringCalculation: {
        findUnique: vi.fn(async () => null),
        create,
      },
    };
    const provider = {
      getResource: vi.fn(async () => ({
        status: 'unavailable' as const,
        reason: 'Provider unavailable',
      })),
    };
    const service = new EngineeringService(
      prisma as unknown as PrismaService,
      provider as unknown as SolarProviderService,
      {
        getCurrentCatalogue: vi.fn(async () => ({
          version: 'phase4-empty',
          inverters: [],
          batteries: [],
          panels: [],
          controllers: [],
        })),
      } as unknown as EngineeringCatalogueService,
    );

    const response = await service.create('user-id', dto);

    expect(response.status).toBe('unavailable');
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-id',
          localId: dto.localId,
          methodologyVersion: '3.0.0-draft',
        }),
      }),
    );
  });

  it('rejects stale optimistic versions', async () => {
    const prisma = {
      engineeringCalculation: {
        findFirst: vi.fn(async () => ({ version: 2 })),
      },
    };
    const service = new EngineeringService(
      prisma as unknown as PrismaService,
      {} as SolarProviderService,
      {
        getCurrentCatalogue: vi.fn(async () => ({
          version: 'phase4-empty',
          inverters: [],
          batteries: [],
          panels: [],
          controllers: [],
        })),
      } as unknown as EngineeringCatalogueService,
    );

    await expect(
      service.update('user-id', 'engineering-id', {
        ...dto,
        expectedVersion: 1,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
