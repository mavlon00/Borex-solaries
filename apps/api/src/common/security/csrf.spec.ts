import { ConfigService } from '@nestjs/config';
import { ForbiddenException } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import { EnvironmentVariables } from '../../config/environment';
import {
  configureCsrf,
  csrfProtection,
  generateCsrfToken,
} from './csrf';

const frontendOrigin = 'https://app.borexsolaris.com';

function createRequest({
  method,
  origin = frontendOrigin,
  ip,
  cookies = {},
  csrfToken,
}: {
  method: string;
  origin?: string;
  ip: string;
  cookies?: Record<string, string>;
  csrfToken?: string;
}): Request {
  const headers: Record<string, string> = {};
  if (origin) {
    headers.origin = origin;
  }
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  return {
    method,
    path: '/api/v1/auth/login',
    ip,
    socket: { remoteAddress: ip },
    cookies,
    headers,
    get: (name: string) => headers[name.toLowerCase()],
  } as unknown as Request;
}

function configureCsrfForTest(): void {
  const values: Partial<EnvironmentVariables> = {
    COOKIE_SECURE: true,
    COOKIE_SAME_SITE: 'lax',
    CSRF_SECRET: 'csrf-secret-123456789012345678901234',
  };
  const config = {
    get: vi.fn((key: keyof EnvironmentVariables) => values[key]),
  } as unknown as ConfigService<EnvironmentVariables, true>;
  configureCsrf(config);
}

describe('CSRF protection middleware', () => {
  it('maps invalid browser tokens to a safe 403 error', () => {
    configureCsrfForTest();
    const request = createRequest({ method: 'POST', ip: '127.0.0.1' });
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

  it('accepts the bootstrap token when proxy IPs differ between requests', () => {
    configureCsrfForTest();
    const bootstrapRequest = createRequest({
      method: 'GET',
      ip: '192.0.2.10',
    });
    const bootstrapResponse = { cookie: vi.fn() } as unknown as Response;
    const csrfToken = generateCsrfToken(
      bootstrapRequest,
      bootstrapResponse,
    );

    expect(bootstrapResponse.cookie).toHaveBeenCalledWith(
      '__Host-borex-csrf',
      csrfToken,
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/',
      }),
    );
    expect(bootstrapResponse.cookie).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(String),
      expect.not.objectContaining({ domain: expect.any(String) }),
    );

    const writeRequest = createRequest({
      method: 'POST',
      ip: '198.51.100.23',
      cookies: { '__Host-borex-csrf': csrfToken },
      csrfToken,
    });
    const next = vi.fn((_error?: Error | string) => undefined);

    csrfProtection(writeRequest, {} as Response, next as NextFunction);

    expect(next).toHaveBeenCalledOnce();
    expect(next.mock.calls[0]?.[0]).toBeUndefined();
  });

  it('rejects a token generated for a different browser origin', () => {
    configureCsrfForTest();
    const bootstrapResponse = { cookie: vi.fn() } as unknown as Response;
    const csrfToken = generateCsrfToken(
      createRequest({ method: 'GET', ip: '192.0.2.10' }),
      bootstrapResponse,
    );
    const writeRequest = createRequest({
      method: 'POST',
      origin: 'https://attacker.example',
      ip: '192.0.2.10',
      cookies: { '__Host-borex-csrf': csrfToken },
      csrfToken,
    });
    const next = vi.fn((_error?: Error | string) => undefined);

    csrfProtection(writeRequest, {} as Response, next as NextFunction);

    expect(next.mock.calls[0]?.[0]).toBeInstanceOf(ForbiddenException);
  });
});
