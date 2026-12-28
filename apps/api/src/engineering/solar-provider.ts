import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'node:crypto';

import type { SolarResourceInput } from '../../../../packages/shared/src/index.js';
import { EnvironmentVariables } from '../config/environment';
import { PrismaService } from '../database/prisma.service';

export type SolarResourceProviderRequest = {
  latitude: number;
  longitude: number;
};

export type SolarProviderErrorCode =
  | 'INVALID_COORDINATES'
  | 'TIMEOUT'
  | 'RATE_LIMITED'
  | 'HTTP_ERROR'
  | 'REDIRECT_UNAVAILABLE'
  | 'INVALID_RESPONSE'
  | 'NETWORK_ERROR'
  | 'UNCONFIGURED';

export type SolarProviderHealthSnapshot = {
  provider: string;
  status: 'available' | 'unavailable';
  checkedAt: string | null;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  lastErrorCode: SolarProviderErrorCode | null;
  lastReason: string | null;
  consecutiveFailures: number;
  totalRequests: number;
  totalFailures: number;
};

export type SolarResourceProviderResult =
  | {
      status: 'available';
      resource: SolarResourceInput;
    }
  | {
      status: 'unavailable';
      errorCode?: SolarProviderErrorCode;
      reason: string;
    };

export interface SolarResourceProvider {
  getResource(
    request: SolarResourceProviderRequest,
  ): Promise<SolarResourceProviderResult>;
}

type PvgisResponse = {
  inputs?: {
    raddatabase?: string;
  };
  outputs?: {
    totals?: {
      fixed?: {
        E_y?: number;
      };
    };
    monthly?: {
      fixed?: Array<{
        month?: number;
        E_d?: number;
        E_m?: number;
        'H(i)_d'?: number;
        'H(i)_m'?: number;
      }>;
    };
  };
};

@Injectable()
export class PvgisProvider implements SolarResourceProvider {
  private fetchImpl: typeof fetch = globalThis.fetch;
  private health: SolarProviderHealthSnapshot = {
    provider: 'pvgis',
    status: 'unavailable',
    checkedAt: null,
    lastSuccessAt: null,
    lastFailureAt: null,
    lastErrorCode: null,
    lastReason: null,
    consecutiveFailures: 0,
    totalRequests: 0,
    totalFailures: 0,
  };

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<
      EnvironmentVariables,
      true
    >,
  ) {}

  setFetchImpl(fetchImpl: typeof fetch): void {
    this.fetchImpl = fetchImpl;
  }

  getHealthSnapshot(): SolarProviderHealthSnapshot {
    return { ...this.health };
  }

  private recordSuccess(): void {
    const now = new Date().toISOString();
    this.health = {
      ...this.health,
      status: 'available',
      checkedAt: now,
      lastSuccessAt: now,
      lastErrorCode: null,
      lastReason: null,
      consecutiveFailures: 0,
      totalRequests: this.health.totalRequests + 1,
    };
  }

  private recordFailure(
    errorCode: SolarProviderErrorCode,
    reason: string,
  ): {
    status: 'unavailable';
    errorCode: SolarProviderErrorCode;
    reason: string;
  } {
    const now = new Date().toISOString();
    this.health = {
      ...this.health,
      status: 'unavailable',
      checkedAt: now,
      lastFailureAt: now,
      lastErrorCode: errorCode,
      lastReason: reason,
      consecutiveFailures: this.health.consecutiveFailures + 1,
      totalRequests: this.health.totalRequests + 1,
      totalFailures: this.health.totalFailures + 1,
    };
    return { status: 'unavailable', errorCode, reason };
  }

  async getResource(
    request: SolarResourceProviderRequest,
  ): Promise<SolarResourceProviderResult> {
    if (
      !Number.isFinite(request.latitude) ||
      request.latitude < -90 ||
      request.latitude > 90 ||
      !Number.isFinite(request.longitude) ||
      request.longitude < -180 ||
      request.longitude > 180
    ) {
      return this.recordFailure(
        'INVALID_COORDINATES',
        'PVGIS coordinates are invalid.',
      );
    }

    const baseUrl = this.configService.get('PVGIS_BASE_URL', {
      infer: true,
    });
    const timeoutMs = this.configService.get('PVGIS_TIMEOUT_MS', {
      infer: true,
    });
    const cacheTtlSeconds = this.configService.get(
      'PVGIS_CACHE_TTL_SECONDS',
      { infer: true },
    );
    const maxRetries = this.configService.get('PVGIS_MAX_RETRIES', {
      infer: true,
    });
    const configurationKey = this.configurationKey(request);
    const now = new Date();

    const cached = await this.prisma.solarResourceCache.findUnique({
      where: {
        provider_latitude_longitude_configurationKey: {
          provider: 'pvgis',
          latitude: request.latitude,
          longitude: request.longitude,
          configurationKey,
        },
      },
    });
    if (cached && cached.expiresAt > now) {
      this.recordSuccess();
      return {
        status: 'available',
        resource: {
          ...(cached.normalized as unknown as SolarResourceInput),
          provider: 'pvgis',
        },
      };
    }

    const query = new URLSearchParams({
      lat: String(request.latitude),
      lon: String(request.longitude),
      raddatabase: 'PVGIS-SARAH3',
      peakpower: '1',
      pvtechchoice: 'crystSi',
      mountingplace: 'free',
      loss: '14',
      angle: '0',
      aspect: '0',
      optimalinclination: '1',
      outputformat: 'json',
      browser: '0',
    });
    const url = `${baseUrl.replace(/\/$/, '')}/PVcalc?${query.toString()}`;
    const attemptResult = await this.fetchWithRetry(
      url,
      timeoutMs,
      maxRetries,
    );
    if (!attemptResult.response) {
      return this.recordFailure(
        attemptResult.timedOut ? 'TIMEOUT' : 'NETWORK_ERROR',
        attemptResult.timedOut
          ? 'PVGIS request timed out after retries. No solar yield was substituted.'
          : 'PVGIS is unavailable after retries. No solar yield was substituted.',
      );
    }
    const response = attemptResult.response;
    if (
      response.redirected ||
      response.url.includes('temporary-unavailability')
    ) {
      return this.recordFailure(
        'REDIRECT_UNAVAILABLE',
        'PVGIS redirected to its temporary-unavailability page.',
      );
    }
    if (!response.ok) {
      const errorCode: SolarProviderErrorCode =
        response.status === 429 || response.status === 529
          ? 'RATE_LIMITED'
          : 'HTTP_ERROR';
      return this.recordFailure(
        errorCode,
        `PVGIS returned HTTP ${response.status}.`,
      );
    }

    let body: PvgisResponse;
    try {
      body = (await response.json()) as PvgisResponse;
    } catch {
      return this.recordFailure(
        'INVALID_RESPONSE',
        'PVGIS returned an invalid JSON response.',
      );
    }

    const normalized = this.normalizeResponse(
      body,
      request,
      url,
    );
    if (!normalized) {
      return this.recordFailure(
        'INVALID_RESPONSE',
        'PVGIS returned incomplete or invalid solar-resource data.',
      );
    }

    const fetchedAt = new Date();
    const expiresAt = new Date(
      fetchedAt.getTime() + cacheTtlSeconds * 1000,
    );
    await this.prisma.solarResourceCache.upsert({
      where: {
        provider_latitude_longitude_configurationKey: {
          provider: 'pvgis',
          latitude: request.latitude,
          longitude: request.longitude,
          configurationKey,
        },
      },
      create: {
        provider: 'pvgis',
        latitude: request.latitude,
        longitude: request.longitude,
        datasetVersion: normalized.datasetVersion,
        configurationKey,
        normalized: normalized as unknown as object,
        sourceMetadata:
          normalized.source as unknown as object,
        fetchedAt,
        expiresAt,
      },
      update: {
        datasetVersion: normalized.datasetVersion,
        normalized: normalized as unknown as object,
        sourceMetadata:
          normalized.source as unknown as object,
        fetchedAt,
        expiresAt,
      },
    });

    this.recordSuccess();
    return { status: 'available', resource: normalized };
  }

  private async fetchWithRetry(
    url: string,
    timeoutMs: number,
    maxRetries: number,
  ): Promise<{ response: Response | null; timedOut: boolean }> {
    let lastResponse: Response | null = null;
    let timedOut = false;
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await this.fetchImpl(url, {
          method: 'GET',
          headers: { accept: 'application/json' },
          signal: controller.signal,
        });
        lastResponse = response;
        timedOut = false;
        if (
          response.ok ||
          (response.status !== 429 &&
            response.status !== 529 &&
            response.status < 500)
        ) {
          return { response, timedOut: false };
        }
      } catch (error) {
        lastResponse = null;
        timedOut =
          controller.signal.aborted ||
          (error instanceof Error && error.name === 'AbortError');
      } finally {
        clearTimeout(timer);
      }
      if (attempt < maxRetries) {
        await new Promise((resolve) =>
          setTimeout(resolve, 250 * 2 ** attempt),
        );
      }
    }
    return { response: lastResponse, timedOut };
  }

  private normalizeResponse(
    body: PvgisResponse,
    request: SolarResourceProviderRequest,
    requestUrl: string,
  ): SolarResourceInput | null {
    const annual =
      body.outputs?.totals?.fixed?.E_y;
    const monthlyRows =
      body.outputs?.monthly?.fixed;
    if (
      !Number.isFinite(annual) ||
      annual === undefined ||
      annual <= 0 ||
      !Array.isArray(monthlyRows) ||
      monthlyRows.length !== 12
    ) {
      return null;
    }

    const validMonthlyRows = monthlyRows.every(
      (row) =>
        typeof row.month === 'number' &&
        Number.isInteger(row.month) &&
        row.month >= 1 &&
        row.month <= 12 &&
        typeof row.E_d === 'number' &&
        Number.isFinite(row.E_d) &&
        row.E_d >= 0 &&
        typeof row.E_m === 'number' &&
        Number.isFinite(row.E_m) &&
        row.E_m >= 0 &&
        typeof row['H(i)_d'] === 'number' &&
        Number.isFinite(row['H(i)_d']) &&
        row['H(i)_d'] >= 0 &&
        typeof row['H(i)_m'] === 'number' &&
        Number.isFinite(row['H(i)_m']) &&
        row['H(i)_m'] >= 0,
    );
    if (!validMonthlyRows) {
      return null;
    }
    const monthly = monthlyRows.map((row) => ({
      month: row.month as number,
      dailyYieldKwh: row.E_d as number,
      monthlyYieldKwh: row.E_m as number,
      dailyIrradiationKwhPerM2: row['H(i)_d'] as number,
      monthlyIrradiationKwhPerM2: row['H(i)_m'] as number,
    }));

    const annualFromMonthly = monthly.reduce(
      (sum, row) => sum + row.monthlyYieldKwh,
      0,
    );
    if (
      Math.abs(annualFromMonthly - annual) >
      Math.max(1, annual * 0.02)
    ) {
      return null;
    }

    const datasetVersion =
      body.inputs?.raddatabase ??
      'PVGIS-SARAH3';
    const retrievedAt = new Date().toISOString();
    return {
      provider: 'pvgis',
      source: {
        sourceName: 'JRC PVGIS',
        sourceUrl: requestUrl,
        documentTitle: 'PVGIS 5.3 PVcalc API',
        documentRevision: 'PVGIS 5.3',
        accessedAt: retrievedAt,
        geographicCoverage:
          'Location-specific provider response',
        limitations:
          'PVGIS response uses the requested 14% system-loss configuration and returns AC PV electricity at the selected output boundary.',
      },
      datasetVersion,
      retrievedAt,
      latitude: request.latitude,
      longitude: request.longitude,
      outputBoundary: 'ac-after-inverter',
      dailyYieldKwhPerKwp: annual / 365,
      includedLosses: [
        'pv-side-losses',
        'wiring-losses',
        'inverter-efficiency',
        'system-losses',
      ],
      excludedLosses: [
        'battery-charging-loss',
        'battery-discharge-loss',
      ],
      monthly,
      providerMetadata: {
        apiVersion: 'PVGIS 5.3',
        radiationDatabase: datasetVersion,
        pvTechnology: 'crystSi',
        mountingPlace: 'free',
        systemLossPercent: 14,
        angleDegrees: 0,
        aspectDegrees: 0,
        optimalInclination: true,
      },
    };
  }

  private configurationKey(
    request: SolarResourceProviderRequest,
  ): string {
    const raw =
      `pvgis:5.3:${request.latitude}:${request.longitude}` +
      ':PVGIS-SARAH3:peakpower=1:pvtechchoice=crystSi' +
      ':mountingplace=free:loss=14:angle=0:aspect=0' +
      ':optimalinclination=1';
    return createHash('sha256').update(raw).digest('base64url');
  }
}

@Injectable()
export class SolarProviderService {
  constructor(private readonly pvgis: PvgisProvider) {}

  async getResource(
    request: SolarResourceProviderRequest,
  ): Promise<SolarResourceProviderResult> {
    return this.pvgis.getResource(request);
  }

  getHealthSnapshot(): SolarProviderHealthSnapshot {
    return this.pvgis.getHealthSnapshot();
  }

  async getStatus(): Promise<{
    status: 'available' | 'unavailable';
    provider: string;
    errorCode?: SolarProviderErrorCode;
    reason?: string;
    health: SolarProviderHealthSnapshot;
  }> {
    const result = await this.pvgis.getResource({
      latitude: 6.5,
      longitude: 3.3,
    });
    const health = this.pvgis.getHealthSnapshot();
    return result.status === 'available'
      ? { status: 'available', provider: 'pvgis', health }
      : {
          status: 'unavailable',
          provider: 'pvgis',
          errorCode: result.errorCode,
          reason: result.reason,
          health,
        };
  }
}

@Injectable()
export class UnavailableSolarProvider implements SolarResourceProvider {
  async getResource(
    _request: SolarResourceProviderRequest,
  ): Promise<SolarResourceProviderResult> {
    return {
      status: 'unavailable',
      reason:
        'No approved solar-resource provider is configured. PVGIS and other providers require source-contract approval before integration.',
    };
  }
}
