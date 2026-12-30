import { InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EnvironmentVariables } from '../config/environment';
import { AuthService } from './auth.service';
import {
  AuthController,
  OAUTH_STATE_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from './auth.controller';
import { GoogleAuthService } from './google-auth.service';

const frontendUrl = 'https://app.borexsolaris.com';
const authUrl =
  'https://accounts.google.com/o/oauth2/v2/auth?state=state-token';

function createController() {
  const configValues: Partial<EnvironmentVariables> = {
    FRONTEND_URL: frontendUrl,
    COOKIE_SECURE: true,
    COOKIE_SAME_SITE: 'lax',
    COOKIE_DOMAIN: undefined,
    REFRESH_TOKEN_TTL_SECONDS: 604800,
  };
  const configService = {
    get: vi.fn((key: keyof EnvironmentVariables) => configValues[key]),
  } as unknown as ConfigService<EnvironmentVariables, true>;
  const googleAuthService = {
    createAuthorizationUrl: vi.fn(async () => authUrl),
    completeAuthorization: vi.fn(async () => ({
      accessToken: 'opaque-access-token',
      refreshToken: 'opaque-refresh-token',
      user: {
        id: 'user-id',
        email: 'user@example.com',
        name: 'Test User',
        createdAt: new Date('2026-01-01T00:00:00Z'),
      },
    })),
  } as unknown as GoogleAuthService;
  const authService = {
    logout: vi.fn(async () => undefined),
    refresh: vi.fn(async () => ({
      accessToken: 'rotated-access-token',
      refreshToken: 'rotated-refresh-token',
      user: {
        id: 'user-id',
        email: 'user@example.com',
        name: 'Test User',
        createdAt: new Date('2026-01-01T00:00:00Z'),
      },
    })),
  } as unknown as AuthService;
  const controller = new AuthController(
    authService,
    configService,
    googleAuthService,
  );
  const response = {
    cookie: vi.fn(),
    clearCookie: vi.fn(),
    redirect: vi.fn(),
  } as unknown as Response;

  return { controller, authService, googleAuthService, response };
}

describe('AuthController Google OAuth routes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sets a short-lived, HttpOnly Lax cookie to bind browser state', async () => {
    const { controller, response } = createController();

    await controller.googleStart(response);

    expect(response.cookie).toHaveBeenCalledWith(
      OAUTH_STATE_COOKIE_NAME,
      'state-token',
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/api/v1/auth/google/callback',
        maxAge: 600_000,
      }),
    );
    expect(response.redirect).toHaveBeenCalledWith(302, authUrl);
  });

  it('rejects callbacks without the initiating browser state cookie', async () => {
    const { controller, googleAuthService, response } = createController();

    await controller.googleCallback(
      'oauth-code',
      'state-token',
      '',
      { correlationId: 'correlation-id', cookies: {} } as never,
      response,
    );

    expect(googleAuthService.completeAuthorization).not.toHaveBeenCalled();
    expect(response.clearCookie).toHaveBeenCalledWith(
      OAUTH_STATE_COOKIE_NAME,
      expect.objectContaining({
        sameSite: 'lax',
        path: '/api/v1/auth/google/callback',
      }),
    );
    expect(response.redirect).toHaveBeenCalledWith(
      302,
      `${frontendUrl}/?auth=google&error=google_sign_in_failed`,
    );
  });

  it('sets the refresh cookie and clears OAuth state for a valid callback', async () => {
    const { controller, googleAuthService, response } = createController();

    await controller.googleCallback(
      'oauth-code',
      'state-token',
      '',
      {
        correlationId: 'correlation-id',
        cookies: { [OAUTH_STATE_COOKIE_NAME]: 'state-token' },
      } as never,
      response,
    );

    expect(googleAuthService.completeAuthorization).toHaveBeenCalledWith(
      'oauth-code',
      'state-token',
    );
    expect(response.cookie).toHaveBeenCalledWith(
      REFRESH_COOKIE_NAME,
      'opaque-refresh-token',
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/api/v1/auth',
        domain: undefined,
      }),
    );
    expect(response.clearCookie).toHaveBeenCalledWith(
      OAUTH_STATE_COOKIE_NAME,
      expect.any(Object),
    );
    expect(response.redirect).toHaveBeenCalledWith(
      302,
      `${frontendUrl}/?auth=google&ok=1`,
    );
  });

  it('rotates the refresh cookie on refresh without returning it in the body', async () => {
    const { controller, authService, response } = createController();

    const result = await controller.refresh(
      { cookies: { [REFRESH_COOKIE_NAME]: 'old-refresh-token' } } as never,
      response,
    );

    expect(authService.refresh).toHaveBeenCalledWith('old-refresh-token');
    expect(result).toMatchObject({
      accessToken: 'rotated-access-token',
      user: { id: 'user-id' },
    });
    expect(result).not.toHaveProperty('refreshToken');
    expect(response.cookie).toHaveBeenCalledWith(
      REFRESH_COOKIE_NAME,
      'rotated-refresh-token',
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/api/v1/auth',
      }),
    );
  });

  it('revokes and clears the host-only refresh cookie on logout', async () => {
    const { controller, authService, response } = createController();

    await controller.logout(
      { cookies: { [REFRESH_COOKIE_NAME]: 'refresh-token' } } as never,
      response,
    );

    expect(authService.logout).toHaveBeenCalledWith('refresh-token');
    expect(response.clearCookie).toHaveBeenCalledWith(
      REFRESH_COOKIE_NAME,
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/api/v1/auth',
      }),
    );
    const clearOptions = vi.mocked(response.clearCookie).mock.calls[0]?.[1];
    expect(clearOptions?.domain).toBeUndefined();
  });

  it('does not expose callback exception details in redirects or logs', async () => {
    const logger = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    const { controller, googleAuthService, response } = createController();
    vi.mocked(googleAuthService.completeAuthorization).mockRejectedValueOnce(
      Object.assign(new Error('secret OAuth token detail'), { code: 'P2021' }),
    );

    await controller.googleCallback(
      'oauth-code',
      'state-token',
      '',
      {
        correlationId: 'correlation-id',
        cookies: { [OAUTH_STATE_COOKIE_NAME]: 'state-token' },
      } as never,
      response,
    );

    expect(response.redirect).toHaveBeenCalledWith(
      302,
      `${frontendUrl}/?auth=google&error=google_sign_in_failed`,
    );
    const output = JSON.stringify(logger.mock.calls);
    expect(output).toContain('correlation-id');
    expect(output).toContain('P2021');
    expect(output).not.toContain('secret OAuth token detail');
    expect(output).not.toContain('oauth-code');
  });

  it('fails cleanly when Google returns an authorization URL without state', async () => {
    const { controller, googleAuthService, response } = createController();
    vi.mocked(googleAuthService.createAuthorizationUrl).mockResolvedValueOnce(
      'https://accounts.google.com/o/oauth2/v2/auth',
    );

    await expect(controller.googleStart(response)).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
    expect(response.cookie).not.toHaveBeenCalled();
    expect(response.redirect).not.toHaveBeenCalled();
  });
});
