import { ConfigService } from '@nestjs/config';
import { ForbiddenException } from '@nestjs/common';
import { doubleCsrf } from 'csrf-csrf';
import { NextFunction, Request, Response } from 'express';

import { EnvironmentVariables } from '../../config/environment';

let csrfUtilities: ReturnType<typeof doubleCsrf> | undefined;

export function configureCsrf(
  configService: ConfigService<EnvironmentVariables, true>,
): void {
  const secure = configService.get('COOKIE_SECURE', { infer: true });
  const sameSite = configService.get('COOKIE_SAME_SITE', { infer: true });

  csrfUtilities = doubleCsrf({
    getSecret: () => configService.get('CSRF_SECRET', { infer: true }),
    getSessionIdentifier: (request: Request) =>
      request.ip ?? request.socket.remoteAddress ?? 'unknown',
    cookieName: secure ? '__Host-borex-csrf' : 'borex-csrf',
    cookieOptions: {
      secure,
      sameSite,
      path: '/',
      httpOnly: true,
    },
  });
}

function getUtilities(): ReturnType<typeof doubleCsrf> {
  if (!csrfUtilities) {
    throw new Error('CSRF protection has not been configured');
  }
  return csrfUtilities;
}

export function csrfProtection(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  if (
    request.method === 'POST' &&
    request.path === '/api/v1/subscriptions/payments/webhook'
  ) {
    next();
    return;
  }
  getUtilities().doubleCsrfProtection(request, response, (error) => {
    if (error) {
      next(new ForbiddenException('Invalid or missing CSRF token'));
      return;
    }
    next();
  });
}

export function generateCsrfToken(
  request: Request,
  response: Response,
): string {
  return getUtilities().generateCsrfToken(request, response);
}
