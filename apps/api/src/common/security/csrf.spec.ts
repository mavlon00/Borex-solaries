import { ConfigService } from '@nestjs/config';
import { ForbiddenException } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import { EnvironmentVariables } from '../../config/environment';
import { configureCsrf, csrfProtection } from './csrf';

describe('CSRF protection middleware', () => {
  it('maps invalid browser tokens to a safe 403 error', () => {
    const values: Partial<EnvironmentVariables> = {
      COOKIE_SECURE: true,
      COOKIE_SAME_SITE: 'none',
      CSRF_SECRET: 'csrf-secret-123456789012345678901234',
    };
    const config = {
      get: vi.fn((key: keyof EnvironmentVariables) => values[key]),
    } as unknown as ConfigService<EnvironmentVariables, true>;
    configureCsrf(config);

    const request = {
      method: 'POST',
      path: '/api/v1/auth/login',
      ip: '127.0.0.1',
      socket: { remoteAddress: '127.0.0.1' },
      cookies: {},
      headers: {},
    } as Request;
    const response = {} as Response;
    const next = vi.fn((_error?: Error | string) => undefined);

    csrfProtection(request, response, next as NextFunction);

    const error = next.mock.calls[0]?.[0];
    expect(error).toBeInstanceOf(ForbiddenException);
    if (!(error instanceof ForbiddenException)) {
      throw new Error('Expected CSRF failure to be a ForbiddenException');
    }
    expect(error.getStatus()).toBe(403);
    expect(error.message).toBe('Invalid or missing CSRF token');
  });
});
