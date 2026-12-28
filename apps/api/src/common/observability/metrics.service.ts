import { Injectable } from '@nestjs/common';

export interface MetricsSnapshot {
  uptimeSeconds: number;
  totalRequests: number;
  totalErrors: number;
  serverErrors: number;
  authFailures: number;
  latencyMs: {
    count: number;
    avg: number;
    max: number;
  };
  timestamp: string;
}

@Injectable()
export class MetricsService {
  private readonly startedAtMs = Date.now();
  private totalRequests = 0;
  private totalErrors = 0;
  private serverErrors = 0;
  private authFailures = 0;
  private latencyCount = 0;
  private latencySumMs = 0;
  private latencyMaxMs = 0;

  recordRequest(path: string, statusCode: number, durationMs: number): void {
    this.totalRequests += 1;
    if (statusCode >= 400) {
      this.totalErrors += 1;
    }
    if (statusCode >= 500) {
      this.serverErrors += 1;
    }
    if (
      path.includes('/auth/') &&
      (statusCode === 401 || statusCode === 403)
    ) {
      this.authFailures += 1;
    }
    if (Number.isFinite(durationMs) && durationMs >= 0) {
      this.latencyCount += 1;
      this.latencySumMs += durationMs;
      if (durationMs > this.latencyMaxMs) {
        this.latencyMaxMs = durationMs;
      }
    }
  }

  getSnapshot(): MetricsSnapshot {
    return {
      uptimeSeconds: Math.floor((Date.now() - this.startedAtMs) / 1000),
      totalRequests: this.totalRequests,
      totalErrors: this.totalErrors,
      serverErrors: this.serverErrors,
      authFailures: this.authFailures,
      latencyMs: {
        count: this.latencyCount,
        avg:
          this.latencyCount > 0
            ? Number((this.latencySumMs / this.latencyCount).toFixed(2))
            : 0,
        max: Number(this.latencyMaxMs.toFixed(2)),
      },
      timestamp: new Date().toISOString(),
    };
  }
}
