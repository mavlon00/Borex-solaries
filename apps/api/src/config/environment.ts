export type EnvironmentName = 'development' | 'test' | 'production';

export interface EnvironmentVariables {
  NODE_ENV: EnvironmentName;
  PORT: number;
  DATABASE_URL: string;
  CORS_ORIGINS: string[];
  JWT_ACCESS_SECRET: string;
  ACCESS_TOKEN_TTL_SECONDS: number;
  REFRESH_TOKEN_TTL_SECONDS: number;
  COOKIE_SECURE: boolean;
  COOKIE_SAME_SITE: 'strict' | 'lax' | 'none';
  COOKIE_DOMAIN?: string;
  CSRF_SECRET: string;
  PVGIS_BASE_URL: string;
  PVGIS_TIMEOUT_MS: number;
  PVGIS_CACHE_TTL_SECONDS: number;
  PVGIS_MAX_RETRIES: number;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_CALLBACK_URL?: string;
  PAYSTACK_SECRET_KEY?: string;
  PAYSTACK_PUBLIC_KEY?: string;
  PAYSTACK_CALLBACK_URL?: string;
  PAYSTACK_WEBHOOK_SECRET?: string;
  R2_ACCOUNT_ID?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  R2_BUCKET_NAME?: string;
  FRONTEND_URL?: string;
  RESEND_API_KEY: string;
  EMAIL_FROM: string;
  PASSWORD_RESET_URL: string;
}

export class EnvironmentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EnvironmentValidationError';
  }
}

function parsePort(value: unknown): number {
  const port = Number(value ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new EnvironmentValidationError('PORT must be an integer between 1 and 65535');
  }
  return port;
}

function parseDatabaseUrl(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new EnvironmentValidationError('DATABASE_URL is required');
  }

  try {
    const url = new URL(value);
    if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') {
      throw new EnvironmentValidationError('DATABASE_URL must use PostgreSQL');
    }
  } catch (error) {
    if (error instanceof EnvironmentValidationError) {
      throw error;
    }
    throw new EnvironmentValidationError('DATABASE_URL must be a valid PostgreSQL URL');
  }

  return value;
}

function parseSecret(value: unknown, name: string): string {
  if (typeof value !== 'string' || value.length < 32) {
    throw new EnvironmentValidationError(
      `${name} must be at least 32 characters`,
    );
  }
  return value;
}

function parseTtl(value: unknown, name: string, defaultValue: number): number {
  const ttl = Number(value ?? defaultValue);
  if (!Number.isInteger(ttl) || ttl < 60 || ttl > 2_592_000) {
    throw new EnvironmentValidationError(
      `${name} must be an integer between 60 and 2592000`,
    );
  }
  return ttl;
}

function parseBoolean(
  value: unknown,
  name: string,
  defaultValue: boolean,
): boolean {
  if (value === undefined) {
    return defaultValue;
  }
  if (value === true || value === 'true') {
    return true;
  }
  if (value === false || value === 'false') {
    return false;
  }
  throw new EnvironmentValidationError(`${name} must be true or false`);
}

function parseSameSite(value: unknown): 'strict' | 'lax' | 'none' {
  const sameSite = value ?? 'strict';
  if (sameSite !== 'strict' && sameSite !== 'lax' && sameSite !== 'none') {
    throw new EnvironmentValidationError(
      'COOKIE_SAME_SITE must be strict, lax, or none',
    );
  }

  return sameSite;
}

function parseOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : undefined;
}

function parseRequiredString(value: unknown, name: string): string {
  const parsed = parseOptionalString(value);
  if (!parsed) {
    throw new EnvironmentValidationError(`${name} is required`);
  }
  return parsed;
}

function parseEmailFrom(value: unknown): string {
  const sender = parseRequiredString(value, 'EMAIL_FROM');
  const address = sender.match(/<([^<>]+)>/)?.[1] ?? sender;
  if (
    /[\r\n]/.test(sender) ||
    !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address)
  ) {
    throw new EnvironmentValidationError(
      'EMAIL_FROM must contain a valid sender email address',
    );
  }
  return sender;
}

function parseHttpUrl(
  value: unknown,
  name: string,
  nodeEnv: EnvironmentName,
): string {
  const parsed = parseRequiredString(value, name);
  try {
    const url = new URL(parsed);
    if (
      (url.protocol !== 'http:' && url.protocol !== 'https:') ||
      (nodeEnv === 'production' && url.protocol !== 'https:')
    ) {
      throw new EnvironmentValidationError(
        `${name} must be an HTTPS URL in production`,
      );
    }
  } catch (error) {
    if (error instanceof EnvironmentValidationError) {
      throw error;
    }
    throw new EnvironmentValidationError(`${name} must be a valid HTTP(S) URL`);
  }
  return parsed;
}

function parsePositiveInteger(
  value: unknown,
  name: string,
  defaultValue: number,
): number {
  const parsed = Number(value ?? defaultValue);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new EnvironmentValidationError(
      `${name} must be a positive integer`,
    );
  }
  return parsed;
}

function parseCorsOrigins(value: unknown, nodeEnv: EnvironmentName): string[] {
  const rawOrigins =
    typeof value === 'string' && value.length > 0
      ? value
      : nodeEnv === 'production'
        ? ''
        : 'http://localhost:5173';

  if (rawOrigins.length === 0) {
    throw new EnvironmentValidationError('CORS_ORIGINS is required in production');
  }

  const origins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  if (origins.length === 0) {
    throw new EnvironmentValidationError('CORS_ORIGINS must contain at least one origin');
  }

  for (const origin of origins) {
    try {
      const url = new URL(origin);
      if (
        (url.protocol !== 'http:' && url.protocol !== 'https:') ||
        url.origin !== origin
      ) {
        throw new EnvironmentValidationError(
          'CORS_ORIGINS must contain exact HTTP(S) origins without paths or trailing slashes',
        );
      }
    } catch (error) {
      if (error instanceof EnvironmentValidationError) {
        throw error;
      }
      throw new EnvironmentValidationError(`Invalid CORS origin: ${origin}`);
    }
  }

  return origins;
}

export function validateEnvironment(config: Record<string, unknown>): EnvironmentVariables {
  const nodeEnv = config.NODE_ENV ?? 'development';
  if (nodeEnv !== 'development' && nodeEnv !== 'test' && nodeEnv !== 'production') {
    throw new EnvironmentValidationError(
      'NODE_ENV must be development, test, or production',
    );
  }

  const cookieSecure = parseBoolean(
    config.COOKIE_SECURE,
    'COOKIE_SECURE',
    nodeEnv === 'production',
  );
  const cookieSameSite = parseSameSite(config.COOKIE_SAME_SITE);
  if (nodeEnv === 'production' && !cookieSecure) {
    throw new EnvironmentValidationError(
      'COOKIE_SECURE must be true in production',
    );
  }
  if (cookieSameSite === 'none' && !cookieSecure) {
    throw new EnvironmentValidationError(
      'COOKIE_SECURE must be true when COOKIE_SAME_SITE is none',
    );
  }

  const accessSecret = parseSecret(config.JWT_ACCESS_SECRET, 'JWT_ACCESS_SECRET');
  const csrfSecret = parseSecret(config.CSRF_SECRET, 'CSRF_SECRET');

  const cookieDomain =
    typeof config.COOKIE_DOMAIN === 'string' && config.COOKIE_DOMAIN.length > 0
      ? config.COOKIE_DOMAIN
      : undefined;
  if (nodeEnv === 'production' && cookieDomain) {
    throw new EnvironmentValidationError(
      'COOKIE_DOMAIN must be unset in production to keep auth cookies host-only',
    );
  }
  const frontendUrl = parseOptionalString(config.FRONTEND_URL);
  if (nodeEnv === 'production' && !frontendUrl) {
    throw new EnvironmentValidationError('FRONTEND_URL is required in production');
  }
  const validatedFrontendUrl = frontendUrl
    ? parseHttpUrl(frontendUrl, 'FRONTEND_URL', nodeEnv)
    : undefined;
  const googleClientId = parseOptionalString(config.GOOGLE_CLIENT_ID);
  const googleClientSecret = parseOptionalString(config.GOOGLE_CLIENT_SECRET);
  const googleCallbackUrl = parseOptionalString(config.GOOGLE_CALLBACK_URL);
  if (
    (googleClientId || googleClientSecret) &&
    (!googleClientId || !googleClientSecret || !googleCallbackUrl)
  ) {
    throw new EnvironmentValidationError(
      'GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_CALLBACK_URL must be configured together',
    );
  }
  if (googleCallbackUrl) {
    const validatedCallbackUrl = parseHttpUrl(
      googleCallbackUrl,
      'GOOGLE_CALLBACK_URL',
      nodeEnv,
    );
    const callback = new URL(validatedCallbackUrl);
    if (callback.pathname !== '/api/v1/auth/google/callback') {
      throw new EnvironmentValidationError(
        'GOOGLE_CALLBACK_URL must use the /api/v1/auth/google/callback route',
      );
    }
  }

  const r2AccountId = parseOptionalString(config.R2_ACCOUNT_ID);
  const r2AccessKeyId = parseOptionalString(config.R2_ACCESS_KEY_ID);
  const r2SecretAccessKey = parseOptionalString(config.R2_SECRET_ACCESS_KEY);
  const r2BucketName = parseOptionalString(config.R2_BUCKET_NAME);
  const r2Values = [
    r2AccountId,
    r2AccessKeyId,
    r2SecretAccessKey,
    r2BucketName,
  ];
  if (r2Values.some(Boolean) && r2Values.some((value) => !value)) {
    throw new EnvironmentValidationError(
      'R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME must be configured together',
    );
  }
  if (r2AccountId && !/^[a-f0-9]{32}$/i.test(r2AccountId)) {
    throw new EnvironmentValidationError('R2_ACCOUNT_ID must be a 32-character account ID');
  }
  if (
    r2BucketName &&
    !/^[a-z0-9](?:[a-z0-9.-]{1,61}[a-z0-9])?$/.test(r2BucketName)
  ) {
    throw new EnvironmentValidationError('R2_BUCKET_NAME must be a valid bucket name');
  }

  return {
    NODE_ENV: nodeEnv,
    PORT: parsePort(config.PORT),
    DATABASE_URL: parseDatabaseUrl(config.DATABASE_URL),
    CORS_ORIGINS: parseCorsOrigins(config.CORS_ORIGINS, nodeEnv),
    JWT_ACCESS_SECRET: accessSecret,
    ACCESS_TOKEN_TTL_SECONDS: parseTtl(
      config.ACCESS_TOKEN_TTL_SECONDS,
      'ACCESS_TOKEN_TTL_SECONDS',
      900,
    ),
    REFRESH_TOKEN_TTL_SECONDS: parseTtl(
      config.REFRESH_TOKEN_TTL_SECONDS,
      'REFRESH_TOKEN_TTL_SECONDS',
      604800,
    ),
    COOKIE_SECURE: cookieSecure,
    COOKIE_SAME_SITE: cookieSameSite,
    COOKIE_DOMAIN: cookieDomain,
    CSRF_SECRET: csrfSecret,
    PVGIS_BASE_URL:
      parseOptionalString(config.PVGIS_BASE_URL) ??
      'https://re.jrc.ec.europa.eu/api/v5_3',
    PVGIS_TIMEOUT_MS: parsePositiveInteger(
      config.PVGIS_TIMEOUT_MS,
      'PVGIS_TIMEOUT_MS',
      10_000,
    ),
    PVGIS_CACHE_TTL_SECONDS: parsePositiveInteger(
      config.PVGIS_CACHE_TTL_SECONDS,
      'PVGIS_CACHE_TTL_SECONDS',
      86_400,
    ),
    PVGIS_MAX_RETRIES: parsePositiveInteger(
      config.PVGIS_MAX_RETRIES,
      'PVGIS_MAX_RETRIES',
      2,
    ),
    GOOGLE_CLIENT_ID: googleClientId,
    GOOGLE_CLIENT_SECRET: googleClientSecret,
    GOOGLE_CALLBACK_URL: googleCallbackUrl,
    PAYSTACK_SECRET_KEY: parseOptionalString(config.PAYSTACK_SECRET_KEY),
    PAYSTACK_PUBLIC_KEY: parseOptionalString(config.PAYSTACK_PUBLIC_KEY),
    PAYSTACK_CALLBACK_URL: parseOptionalString(config.PAYSTACK_CALLBACK_URL),
    PAYSTACK_WEBHOOK_SECRET: parseOptionalString(config.PAYSTACK_WEBHOOK_SECRET),
    R2_ACCOUNT_ID: r2AccountId,
    R2_ACCESS_KEY_ID: r2AccessKeyId,
    R2_SECRET_ACCESS_KEY: r2SecretAccessKey,
    R2_BUCKET_NAME: r2BucketName,
    FRONTEND_URL: validatedFrontendUrl,
    RESEND_API_KEY: parseRequiredString(config.RESEND_API_KEY, 'RESEND_API_KEY'),
    EMAIL_FROM: parseEmailFrom(config.EMAIL_FROM),
    PASSWORD_RESET_URL: parseHttpUrl(
      config.PASSWORD_RESET_URL,
      'PASSWORD_RESET_URL',
      nodeEnv,
    ),
  };
}
