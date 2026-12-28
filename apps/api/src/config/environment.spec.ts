import { describe, expect, it } from 'vitest';

import {
  EnvironmentValidationError,
  validateEnvironment,
} from './environment';

describe('validateEnvironment', () => {
  it('returns validated development configuration', () => {
    expect(
      validateEnvironment({
        NODE_ENV: 'development',
        PORT: '3001',
        DATABASE_URL: 'postgresql://borex:borex@localhost:5432/borex_solaris',
        CORS_ORIGINS: 'http://localhost:5173,http://127.0.0.1:5173',
        JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
        ACCESS_TOKEN_TTL_SECONDS: '900',
        REFRESH_TOKEN_TTL_SECONDS: '604800',
        COOKIE_SECURE: 'false',
        COOKIE_SAME_SITE: 'strict',
        CSRF_SECRET: 'csrf-secret-123456789012345678901234',
      }),
    ).toEqual({
      NODE_ENV: 'development',
      PORT: 3001,
      DATABASE_URL: 'postgresql://borex:borex@localhost:5432/borex_solaris',
      CORS_ORIGINS: ['http://localhost:5173', 'http://127.0.0.1:5173'],
      JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
      ACCESS_TOKEN_TTL_SECONDS: 900,
      REFRESH_TOKEN_TTL_SECONDS: 604800,
      COOKIE_SECURE: false,
      COOKIE_SAME_SITE: 'strict',
      COOKIE_DOMAIN: undefined,
      CSRF_SECRET: 'csrf-secret-123456789012345678901234',
      RESEND_API_KEY: undefined,
      EMAIL_FROM: undefined,
      PASSWORD_RESET_URL: undefined,
      PVGIS_BASE_URL: 'https://re.jrc.ec.europa.eu/api/v5_3',
      PVGIS_TIMEOUT_MS: 10_000,
      PVGIS_CACHE_TTL_SECONDS: 86_400,
      PVGIS_MAX_RETRIES: 2,
    });
  });

  it('rejects invalid environment values', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'staging',
        DATABASE_URL: 'postgresql://localhost/borex',
        JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
        CSRF_SECRET: 'csrf-secret-123456789012345678901234',
      }),
    ).toThrow(EnvironmentValidationError);

    expect(() =>
      validateEnvironment({
        NODE_ENV: 'test',
        PORT: 'not-a-port',
        DATABASE_URL: 'postgresql://localhost/borex',
        JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
        CSRF_SECRET: 'csrf-secret-123456789012345678901234',
      }),
    ).toThrow(EnvironmentValidationError);

    expect(() =>
      validateEnvironment({
        NODE_ENV: 'test',
        DATABASE_URL: 'mysql://localhost/borex',
        JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
        CSRF_SECRET: 'csrf-secret-123456789012345678901234',
      }),
    ).toThrow(EnvironmentValidationError);
  });

  it('requires explicit CORS origins in production', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://localhost/borex',
        JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
        CSRF_SECRET: 'csrf-secret-123456789012345678901234',
      }),
    ).toThrow(EnvironmentValidationError);
  });
});
