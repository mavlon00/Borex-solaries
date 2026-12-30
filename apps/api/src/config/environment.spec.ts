import { describe, expect, it } from 'vitest';

import {
  EnvironmentValidationError,
  validateEnvironment,
} from './environment';

const validEmailConfiguration = {
  RESEND_API_KEY: 'test-resend-api-key',
  EMAIL_FROM: 'Borex <no-reply@example.com>',
  PASSWORD_RESET_URL: 'http://localhost:5173',
};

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
        ...validEmailConfiguration,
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
      ...validEmailConfiguration,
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

  it('requires all transactional email environment variables', () => {
    const { RESEND_API_KEY: _key, ...withoutKey } = validEmailConfiguration;
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'test',
        DATABASE_URL: 'postgresql://localhost/borex',
        JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
        CSRF_SECRET: 'csrf-secret-123456789012345678901234',
        ...withoutKey,
      }),
    ).toThrow('RESEND_API_KEY is required');

    expect(() =>
      validateEnvironment({
        NODE_ENV: 'test',
        DATABASE_URL: 'postgresql://localhost/borex',
        JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
        CSRF_SECRET: 'csrf-secret-123456789012345678901234',
        RESEND_API_KEY: 'test-resend-api-key',
        PASSWORD_RESET_URL: 'http://localhost:5173',
      }),
    ).toThrow('EMAIL_FROM is required');

    expect(() =>
      validateEnvironment({
        NODE_ENV: 'test',
        DATABASE_URL: 'postgresql://localhost/borex',
        JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
        CSRF_SECRET: 'csrf-secret-123456789012345678901234',
        RESEND_API_KEY: 'test-resend-api-key',
        EMAIL_FROM: 'Borex <no-reply@example.com>',
      }),
    ).toThrow('PASSWORD_RESET_URL is required');
  });

  it('requires HTTPS email landing URLs in production', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://localhost/borex',
        CORS_ORIGINS: 'https://app.example.com',
        FRONTEND_URL: 'https://app.example.com',
        JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
        CSRF_SECRET: 'csrf-secret-123456789012345678901234',
        RESEND_API_KEY: 'test-resend-api-key',
        EMAIL_FROM: 'Borex <no-reply@example.com>',
        PASSWORD_RESET_URL: 'http://app.example.com',
      }),
    ).toThrow('PASSWORD_RESET_URL must be an HTTPS URL in production');
  });

  it('requires production frontend URLs and complete Google OAuth settings', () => {
    const production = {
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://localhost/borex',
      CORS_ORIGINS: 'https://app.borexsolaris.com',
      JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
      CSRF_SECRET: 'csrf-secret-123456789012345678901234',
      RESEND_API_KEY: 'test-resend-api-key',
      EMAIL_FROM: 'Borex <no-reply@example.com>',
      PASSWORD_RESET_URL: 'https://app.borexsolaris.com/reset-password',
      FRONTEND_URL: 'https://app.borexsolaris.com',
      COOKIE_SECURE: 'true',
      COOKIE_SAME_SITE: 'lax',
    };

    const validated = validateEnvironment({
      ...production,
      GOOGLE_CLIENT_ID: 'client-id',
      GOOGLE_CLIENT_SECRET: 'client-secret',
      GOOGLE_CALLBACK_URL:
        'https://api.borexsolaris.com/api/v1/auth/google/callback',
    });

    expect(validated.GOOGLE_CALLBACK_URL).toBe(
      'https://api.borexsolaris.com/api/v1/auth/google/callback',
    );
    expect(validated.CORS_ORIGINS).toEqual([
      'https://app.borexsolaris.com',
    ]);
    expect(validated.COOKIE_SECURE).toBe(true);
    expect(validated.COOKIE_SAME_SITE).toBe('lax');
    expect(validated.COOKIE_DOMAIN).toBeUndefined();

    expect(() =>
      validateEnvironment({
        ...production,
        GOOGLE_CLIENT_ID: 'client-id',
      }),
    ).toThrow('must be configured together');

    expect(() =>
      validateEnvironment({
        ...production,
        GOOGLE_CLIENT_ID: 'client-id',
        GOOGLE_CLIENT_SECRET: 'client-secret',
        GOOGLE_CALLBACK_URL: 'https://api.borexsolaris.com/wrong-route',
      }),
    ).toThrow('must use the /api/v1/auth/google/callback route');

    expect(() =>
      validateEnvironment({
        ...production,
        FRONTEND_URL: undefined,
      }),
    ).toThrow('FRONTEND_URL is required in production');
  });

  it('requires secure host-only cookies in production', () => {
    const production = {
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://localhost/borex',
      CORS_ORIGINS: 'https://app.borexsolaris.com',
      JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
      CSRF_SECRET: 'csrf-secret-123456789012345678901234',
      RESEND_API_KEY: 'test-resend-api-key',
      EMAIL_FROM: 'Borex <no-reply@example.com>',
      PASSWORD_RESET_URL: 'https://app.borexsolaris.com/reset-password',
      FRONTEND_URL: 'https://app.borexsolaris.com',
      COOKIE_SECURE: 'true',
      COOKIE_SAME_SITE: 'lax',
    };

    expect(() =>
      validateEnvironment({ ...production, COOKIE_SECURE: 'false' }),
    ).toThrow('COOKIE_SECURE must be true in production');
    expect(() =>
      validateEnvironment({
        ...production,
        COOKIE_DOMAIN: '.borexsolaris.com',
      }),
    ).toThrow('COOKIE_DOMAIN must be unset in production');
  });

  it('allows Google OAuth to remain disabled when only the callback URL is present', () => {
    expect(
      validateEnvironment({
        NODE_ENV: 'development',
        DATABASE_URL: 'postgresql://localhost/borex',
        JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
        CSRF_SECRET: 'csrf-secret-123456789012345678901234',
        ...validEmailConfiguration,
        GOOGLE_CALLBACK_URL:
          'http://127.0.0.1:3001/api/v1/auth/google/callback',
      }).GOOGLE_CALLBACK_URL,
    ).toBe('http://127.0.0.1:3001/api/v1/auth/google/callback');
  });

  it('rejects CORS entries that are not exact origins', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'test',
        DATABASE_URL: 'postgresql://localhost/borex',
        CORS_ORIGINS: 'https://app.example.com/',
        JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
        CSRF_SECRET: 'csrf-secret-123456789012345678901234',
        ...validEmailConfiguration,
      }),
    ).toThrow('exact HTTP(S) origins');
  });

  it('rejects invalid sender addresses', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'test',
        DATABASE_URL: 'postgresql://localhost/borex',
        JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
        CSRF_SECRET: 'csrf-secret-123456789012345678901234',
        RESEND_API_KEY: 'test-resend-api-key',
        EMAIL_FROM: 'Borex <not-an-email>',
        PASSWORD_RESET_URL: 'http://localhost:5173',
      }),
    ).toThrow('EMAIL_FROM must contain a valid sender email address');
  });

  it('accepts a complete R2 configuration and rejects partial configuration', () => {
    const required = {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://localhost/borex',
      JWT_ACCESS_SECRET: 'access-secret-123456789012345678901234',
      CSRF_SECRET: 'csrf-secret-123456789012345678901234',
      ...validEmailConfiguration,
    };
    expect(
      validateEnvironment({
        ...required,
        R2_ACCOUNT_ID: 'a'.repeat(32),
        R2_ACCESS_KEY_ID: 'test-access-key',
        R2_SECRET_ACCESS_KEY: 'test-secret-key',
        R2_BUCKET_NAME: 'borex-profile-photos',
      }),
    ).toMatchObject({
      R2_ACCOUNT_ID: 'a'.repeat(32),
      R2_BUCKET_NAME: 'borex-profile-photos',
    });

    expect(() =>
      validateEnvironment({
        ...required,
        R2_ACCOUNT_ID: 'a'.repeat(32),
      }),
    ).toThrow('must be configured together');
    expect(() =>
      validateEnvironment({
        ...required,
        R2_ACCOUNT_ID: 'invalid',
        R2_ACCESS_KEY_ID: 'test-access-key',
        R2_SECRET_ACCESS_KEY: 'test-secret-key',
        R2_BUCKET_NAME: 'borex-profile-photos',
      }),
    ).toThrow('R2_ACCOUNT_ID must be a 32-character account ID');
  });
});
