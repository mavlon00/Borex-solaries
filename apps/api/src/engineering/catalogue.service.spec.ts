import { BadRequestException, ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../database/prisma.service';
import { EngineeringCatalogueService } from './catalogue.service';

const panelDto = {
  category: 'PANEL' as const,
  modelKey: 'test-panel',
  manufacturer: 'Synthetic',
  model: 'Synthetic panel',
  specification: {
    ratedPowerW: 445,
    vocV: 35.7,
    vmpV: 29.9,
    iscA: 15.84,
    impA: 14.89,
    maximumSystemVoltageV: 1500,
    temperatureCoefficientVocPercentPerC: -0.24,
    temperatureCoefficientPowerPercentPerC: -0.29,
  },
  fieldSources: {},
  sourceReferences: {
    sources: [
      {
        sourceName: 'Official synthetic test source',
        documentRevision: 'test-1',
      },
    ],
  },
  limitations: {},
  verificationStatus: 'VERIFIED' as const,
  verificationDate: '2026-12-27T00:00:00Z',
  reviewer: 'Phase 4 test',
};

describe('EngineeringCatalogueService', () => {
  it('publishes a verified component and a new catalogue snapshot', async () => {
    const prisma = {
      engineeringCatalogueSnapshot: {
        findFirst: vi.fn(async () => null),
        create: vi.fn(async () => ({ id: 'snapshot-id' })),
      },
      engineeringComponent: {
        create: vi.fn(async () => ({ id: 'component-id' })),
      },
      $transaction: vi.fn(async (operations) => operations),
    };
    const service = new EngineeringCatalogueService(
      prisma as unknown as PrismaService,
    );

    const component = await service.create('admin-id', panelDto);

    expect(component.category).toBe('PANEL');
    expect(component.verificationStatus).toBe('VERIFIED');
    expect(component.catalogueVersion).toMatch(/^phase4-/);
    expect(prisma.engineeringComponent.create).toHaveBeenCalledOnce();
    expect(
      prisma.engineeringCatalogueSnapshot.create,
    ).toHaveBeenCalledOnce();
  });

  it('rejects verified components with missing critical fields', async () => {
    const prisma = {
      engineeringCatalogueSnapshot: {
        findFirst: vi.fn(async () => null),
      },
    };
    const service = new EngineeringCatalogueService(
      prisma as unknown as PrismaService,
    );

    await expect(
      service.create('admin-id', {
        ...panelDto,
        specification: {
          ratedPowerW: 445,
        },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects duplicate model keys in the current catalogue', async () => {
    const prisma = {
      engineeringCatalogueSnapshot: {
        findFirst: vi.fn(async () => ({
          version: 'phase4-current',
          components: [
            {
              id: 'existing-id',
              category: 'PANEL',
              modelKey: 'test-panel',
            },
          ],
        })),
      },
    };
    const service = new EngineeringCatalogueService(
      prisma as unknown as PrismaService,
    );

    await expect(
      service.create('admin-id', panelDto),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
