import { describe, expect, it, vi } from 'vitest';
import { NextFunction, Response } from 'express';

import {
  RequestLoggerMiddleware,
  RequestWithCorrelationId,
} from '../middleware/request-logger.middleware';
import { MetricsService } from './metrics.service';

describe('Observability', () => {
  it('records request, error, auth failure, and latency metrics', () => {
    const metrics = new MetricsService();
    metrics.recordRequest('/api/v1/health', 200, 12.5);
    metrics.recordRequest('/api/v1/auth/login', 401, 25.0);
    metrics.recordRequest('/api/v1/projects', 500, 40.5);

    const snapshot = metrics.getSnapshot();
    expect(snapshot.totalRequests).toBe(3);
    expect(snapshot.totalErrors).toBe(2);
    expect(snapshot.serverErrors).toBe(1);
    expect(snapshot.authFailures).toBe(1);
    expect(snapshot.latencyMs.count).toBe(3);
    expect(snapshot.latencyMs.max).toBe(40.5);
    expect(snapshot.latencyMs.avg).toBeCloseTo(26.0, 2);
  });

  it('propagates or generates correlation IDs and records metrics on response finish', () => {
    const metrics = new MetricsService();
    const middleware = new RequestLoggerMiddleware(metrics);
    const finishHandlers: Array<() => void> = [];
    const headers = new Map<string, string>();
    const request = {
      method: 'GET',
      path: '/api/v1/health',
      originalUrl: '/api/v1/health',
      header: vi.fn((name: string) =>
        name.toLowerCase() === 'x-correlation-id' ? 'corr-123' : undefined,
      ),
    } as unknown as RequestWithCorrelationId;
    const response = {
      statusCode: 200,
      setHeader: vi.fn((k: string, v: string) => {
        headers.set(k.toLowerCase(), v);
      }),
      on: vi.fn((event: string, cb: () => void) => {
        if (event === 'finish') finishHandlers.push(cb);
      }),
    } as unknown as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware.use(request, response, next);
    expect(request.correlationId).toBe('corr-123');
    expect(headers.get('x-correlation-id')).toBe('corr-123');
    expect(next).toHaveBeenCalledOnce();

    for (const cb of finishHandlers) cb();
    expect(metrics.getSnapshot().totalRequests).toBe(1);
  });
});
