import { Injectable, Optional } from '@nestjs/common';

import {
  MetricsService,
  MetricsSnapshot,
} from '../common/observability/metrics.service';
import { PrismaService } from '../database/prisma.service';
import {
  SolarProviderHealthSnapshot,
  SolarProviderService,
} from '../engineering/solar-provider';

export interface HealthResponse {
  status: 'ok';
  timestamp: string;
  database: {
    status: 'ok';
  };
}

export interface LivenessResponse {
  status: 'ok';
  timestamp: string;
  uptimeSeconds: number;
}

export interface ProviderHealthResponse {
  timestamp: string;
  solar: SolarProviderHealthSnapshot;
}

export interface OperationalMetricsResponse {
  metrics: MetricsSnapshot;
  solarProvider: SolarProviderHealthSnapshot | null;
}

@Injectable()
export class HealthService {
  private readonly startedAtMs = Date.now();

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly metricsService?: MetricsService,
    @Optional() private readonly solarProvider?: SolarProviderService,
  ) {}

  async check(): Promise<HealthResponse> {
    await this.prisma.checkConnection();

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: {
        status: 'ok',
      },
    };
  }

  liveness(): LivenessResponse {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor((Date.now() - this.startedAtMs) / 1000),
    };
  }

  async readiness(): Promise<HealthResponse> {
    return this.check();
  }

  providerHealth(): ProviderHealthResponse {
    const snapshot = this.solarProvider?.getHealthSnapshot() ?? {
      provider: 'pvgis',
      status: 'unavailable',
      checkedAt: null,
      lastSuccessAt: null,
      lastFailureAt: null,
      lastErrorCode: 'UNCONFIGURED',
      lastReason: 'Solar provider not initialized.',
      consecutiveFailures: 0,
      totalRequests: 0,
      totalFailures: 0,
    };
    return {
      timestamp: new Date().toISOString(),
      solar: snapshot,
    };
  }

  getMetrics(): OperationalMetricsResponse {
    return {
      metrics: this.metricsService?.getSnapshot() ?? {
        uptimeSeconds: Math.floor((Date.now() - this.startedAtMs) / 1000),
        totalRequests: 0,
        totalErrors: 0,
        serverErrors: 0,
        authFailures: 0,
        latencyMs: { count: 0, avg: 0, max: 0 },
        timestamp: new Date().toISOString(),
      },
      solarProvider: this.solarProvider?.getHealthSnapshot() ?? null,
    };
  }
}
