import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';

import { EnvironmentVariables } from '../config/environment';
import { PrismaService } from '../database/prisma.service';
import { PvgisProvider } from './solar-provider';

function pvgisResponse(): Response {
  const monthly = Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    E_d: 10,
    E_m: 300,
    'H(i)_d': 5,
    'H(i)_m': 150,
  }));
  return new Response(
    JSON.stringify({
      inputs: { raddatabase: 'PVGIS-SARAH3' },
      outputs: {
        totals: { fixed: { E_y: 3600 } },
        monthly: { fixed: monthly },
      },
    }),
    {
      status: 200,
      headers: { 'content-type': 'application/json' },
    },
  );
}

function createProvider(
  cache: Record<string, unknown> | null = null,
) {
  const prisma = {
    solarResourceCache: {
      findUnique: vi.fn(async () => cache),
      upsert: vi.fn(async () => ({})),
    },
  };
  const config = {
    get: vi.fn((key: string) => {
      if (key === 'PVGIS_BASE_URL') {
        return 'https://example.test/api/v5_3';
      }
      if (key === 'PVGIS_TIMEOUT_MS') return 100;
      if (key === 'PVGIS_CACHE_TTL_SECONDS') return 3600;
      if (key === 'PVGIS_MAX_RETRIES') return 1;
      return undefined;
    }),
  };
  const provider = new PvgisProvider(
    prisma as unknown as PrismaService,
    config as unknown as ConfigService<EnvironmentVariables, true>,
  );
  return { provider, prisma };
}

describe('PvgisProvider', () => {
  it('normalizes an official-shaped response and preserves source metadata', async () => {
    const { provider, prisma } = createProvider();
    provider.setFetchImpl(
      vi.fn(async () => pvgisResponse()) as unknown as typeof fetch,
    );

    const result = await provider.getResource({
      latitude: 6.5,
      longitude: 3.3,
    });

    expect(result.status).toBe('available');
    if (result.status === 'available') {
      expect(result.resource.dailyYieldKwhPerKwp).toBeCloseTo(
        3600 / 365,
        10,
      );
      expect(result.resource.outputBoundary).toBe('ac-after-inverter');
      expect(result.resource.monthly).toHaveLength(12);
      expect(result.resource.source.documentRevision).toBe('PVGIS 5.3');
      expect(result.resource.providerMetadata?.systemLossPercent).toBe(14);
    }
    expect(prisma.solarResourceCache.upsert).toHaveBeenCalledOnce();
  });

  it('rejects inconsistent monthly and annual totals', async () => {
    const { provider } = createProvider();
    provider.setFetchImpl(
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            inputs: { raddatabase: 'PVGIS-SARAH3' },
            outputs: {
              totals: { fixed: { E_y: 5000 } },
              monthly: {
                fixed: Array.from({ length: 12 }, (_, index) => ({
                  month: index + 1,
                  E_d: 10,
                  E_m: 300,
                  'H(i)_d': 5,
                  'H(i)_m': 150,
                })),
              },
            },
          }),
          { status: 200 },
        ),
      ) as unknown as typeof fetch,
    );

    const result = await provider.getResource({
      latitude: 6.5,
      longitude: 3.3,
    });
    expect(result).toMatchObject({
      status: 'unavailable',
      errorCode: 'INVALID_RESPONSE',
      reason:
        'PVGIS returned incomplete or invalid solar-resource data.',
    });
    expect(provider.getHealthSnapshot()).toMatchObject({
      provider: 'pvgis',
      status: 'unavailable',
      lastErrorCode: 'INVALID_RESPONSE',
      consecutiveFailures: 1,
      totalFailures: 1,
    });
  });

  it('returns a cache hit without calling the provider', async () => {
    const resource = {
      provider: 'pvgis',
      source: {
        sourceName: 'JRC PVGIS',
        limitations: 'test',
      },
      datasetVersion: 'PVGIS-SARAH3',
      retrievedAt: '2026-12-27T00:00:00.000Z',
      latitude: 6.5,
      longitude: 3.3,
      outputBoundary: 'ac-after-inverter',
      dailyYieldKwhPerKwp: 10,
      includedLosses: [],
      excludedLosses: [],
    };
    const { provider } = createProvider({
      normalized: resource,
      expiresAt: new Date(Date.now() + 60_000),
    });
    const fetchImpl = vi.fn(async () => pvgisResponse());
    provider.setFetchImpl(fetchImpl as unknown as typeof fetch);

    const result = await provider.getResource({
      latitude: 6.5,
      longitude: 3.3,
    });

    expect(result.status).toBe('available');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('retries transient rate limiting and succeeds', async () => {
    const { provider } = createProvider();
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'rate limited' }), {
          status: 429,
        }),
      )
      .mockResolvedValueOnce(pvgisResponse());
    provider.setFetchImpl(fetchImpl as unknown as typeof fetch);

    const result = await provider.getResource({
      latitude: 6.5,
      longitude: 3.3,
    });

    expect(result.status).toBe('available');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('returns unavailable on timeout', async () => {
    const { provider } = createProvider();
    provider.setFetchImpl(
      vi.fn(
        async (_url: string | URL | Request, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () =>
              reject(new DOMException('aborted', 'AbortError')),
            );
          }),
      ) as unknown as typeof fetch,
    );

    const result = await provider.getResource({
      latitude: 6.5,
      longitude: 3.3,
    });
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.errorCode).toBe('TIMEOUT');
    }
    const health = provider.getHealthSnapshot();
    expect(health.status).toBe('unavailable');
    expect(health.lastErrorCode).toBe('TIMEOUT');
    expect(health.consecutiveFailures).toBe(1);
  });

  it('classifies invalid coordinates and temporary unavailability redirects', async () => {
    const { provider } = createProvider();
    const invalidCoords = await provider.getResource({
      latitude: 95,
      longitude: 3.3,
    });
    expect(invalidCoords).toMatchObject({
      status: 'unavailable',
      errorCode: 'INVALID_COORDINATES',
    });

    provider.setFetchImpl(
      vi.fn(async () => ({
        ok: true,
        status: 200,
        redirected: true,
        url: 'https://re.jrc.ec.europa.eu/temporary-unavailability',
      })) as unknown as typeof fetch,
    );
    const redirected = await provider.getResource({
      latitude: 6.5,
      longitude: 3.3,
    });
    expect(redirected).toMatchObject({
      status: 'unavailable',
      errorCode: 'REDIRECT_UNAVAILABLE',
    });
  });
});
