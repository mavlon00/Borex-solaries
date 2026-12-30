import { Injectable, Logger, NestMiddleware, Optional } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

import { MetricsService } from '../observability/metrics.service';

export type RequestWithCorrelationId = Request & {
  correlationId?: string;
};

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RequestLoggerMiddleware.name);

  constructor(
    @Optional() private readonly metricsService?: MetricsService,
  ) {}

  use(
    request: RequestWithCorrelationId,
    response: Response,
    next: NextFunction,
  ): void {
    const incoming = request.header('x-correlation-id');
    const correlationId =
      typeof incoming === 'string' &&
      /^[a-zA-Z0-9._-]{1,64}$/.test(incoming.trim())
        ? incoming.trim()
        : randomUUID();
    request.correlationId = correlationId;
    response.setHeader('x-correlation-id', correlationId);

    const startedAt = process.hrtime.bigint();

    response.on('finish', () => {
      const durationMs =
        Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      const path = request.path;
      this.metricsService?.recordRequest(path, response.statusCode, durationMs);
      this.logger.log(
        JSON.stringify({
          event: 'http.request.completed',
          correlationId,
          method: request.method,
          path: request.path,
          status: response.statusCode,
          durationMs: Number(durationMs.toFixed(1)),
        }),
      );
    });

    next();
  }
}
