import { ArgumentsHost, Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GlobalExceptionFilter } from './global-exception.filter';
import { RequestWithCorrelationId } from '../middleware/request-logger.middleware';

describe('GlobalExceptionFilter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns generic server errors and logs only safe correlated diagnostics', () => {
    const logger = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    const request = {
      correlationId: 'request-correlation-id',
      method: 'GET',
      path: '/api/v1/auth/google/callback',
      originalUrl:
        '/api/v1/auth/google/callback?code=private-code&state=private-state',
      url: '/api/v1/auth/google/callback?code=private-code&state=private-state',
    } as RequestWithCorrelationId;
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    const host = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response,
      }),
    } as unknown as ArgumentsHost;
    const error = Object.assign(
      new Error('secret database connection and token details'),
      { code: 'P2021' },
    );

    new GlobalExceptionFilter().catch(error, host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/api/v1/auth/google/callback',
        correlationId: 'request-correlation-id',
        error: 'Internal Server Error',
        message: 'Internal server error',
      }),
    );
    const output = JSON.stringify({
      response: response.json.mock.calls,
      logs: logger.mock.calls,
    });
    expect(output).toContain('P2021');
    expect(output).not.toContain('private-code');
    expect(output).not.toContain('private-state');
    expect(output).not.toContain('secret database connection');
  });
});
