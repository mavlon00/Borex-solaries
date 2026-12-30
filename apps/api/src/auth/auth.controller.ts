import {
  BadRequestException,
  Body,
  Controller,
  ConflictException,
  Get,
  HttpCode,
  HttpStatus,
  InternalServerErrorException,
  Logger,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';

import {
  generateCsrfToken,
} from '../common/security/csrf';
import { EnvironmentVariables } from '../config/environment';
import { RequestWithCorrelationId } from '../common/middleware/request-logger.middleware';
import { AuthService, AuthUser } from './auth.service';
import { CurrentUser } from './current-user.decorator';
import { LoginDto } from './dtos/login.dto';
import {
  ForgotPasswordDto,
  ResendVerificationDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './dtos/password-reset.dto';
import { RegisterDto } from './dtos/register.dto';
import { UpdateProfileDto } from './dtos/update-profile.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import {
  GoogleAuthService,
  OAUTH_STATE_TTL_SECONDS,
} from './google-auth.service';

export const REFRESH_COOKIE_NAME = 'refresh_token';
export const OAUTH_STATE_COOKIE_NAME = 'borex_oauth_state';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService<EnvironmentVariables, true>,
    private readonly googleAuthService: GoogleAuthService,
  ) {}

  @Get('google/start')
  async googleStart(@Res() response: Response): Promise<void> {
    const authorizationUrl =
      await this.googleAuthService.createAuthorizationUrl();
    const state = new URL(authorizationUrl).searchParams.get('state');
    if (!state) {
      throw new InternalServerErrorException(
        'Google authorization could not be started',
      );
    }
    response.cookie(OAUTH_STATE_COOKIE_NAME, state, {
      httpOnly: true,
      secure: this.configService.get('COOKIE_SECURE', { infer: true }),
      sameSite: 'lax',
      path: '/api/v1/auth/google/callback',
      maxAge: OAUTH_STATE_TTL_SECONDS * 1000,
    });
    response.redirect(302, authorizationUrl);
  }

  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('error') oauthError: string,
    @Req() request: RequestWithCorrelationId,
    @Res() response: Response,
  ): Promise<void> {
    const frontendUrl =
      this.configService.get('FRONTEND_URL', { infer: true }) ??
      'http://127.0.0.1:5173';
    if (oauthError) {
      this.clearOAuthStateCookie(response);
      response.redirect(
        302,
        `${frontendUrl.replace(/\/$/, '')}/?auth=google&error=${oauthError === 'access_denied' ? 'google_sign_in_cancelled' : 'google_sign_in_failed'}`,
      );
      return;
    }
    const stateCookie = request.cookies?.[OAUTH_STATE_COOKIE_NAME];
    if (!code || !state || !this.matchesOAuthState(state, stateCookie)) {
      this.clearOAuthStateCookie(response);
      response.redirect(
        302,
        `${frontendUrl.replace(/\/$/, '')}/?auth=google&error=google_sign_in_failed`,
      );
      return;
    }
    try {
      const result = await this.googleAuthService.completeAuthorization(
        code,
        state,
      );
      this.setRefreshCookie(response, result.refreshToken);
      this.clearOAuthStateCookie(response);
      response.redirect(
        302,
        `${frontendUrl.replace(/\/$/, '')}/?auth=google&ok=1`,
      );
    } catch (error) {
      const details =
        typeof error === 'object' && error !== null
          ? (error as { code?: unknown })
          : undefined;
      const diagnosticCode =
        typeof details?.code === 'string' && /^P\d{4}$/.test(details.code)
          ? details.code
          : undefined;
      this.logger.error(
        JSON.stringify({
          event: 'auth.google_callback_failed',
          correlationId: request.correlationId ?? 'unknown',
          errorType: error instanceof Error ? error.name : typeof error,
          ...(diagnosticCode ? { diagnosticCode } : {}),
        }),
      );
      this.clearOAuthStateCookie(response);
      const publicError =
        error instanceof ConflictException
          ? 'google_account_conflict'
          : 'google_sign_in_failed';
      response.redirect(
        302,
        `${frontendUrl.replace(/\/$/, '')}/?auth=google&error=${publicError}`,
      );
    }
  }

  @Get('csrf-token')
  csrfToken(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): { csrfToken: string } {
    return {
      csrfToken: generateCsrfToken(request, response),
    };
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ accessToken: string; user: AuthUser }> {
    const result = await this.authService.register(dto);
    this.setRefreshCookie(response, result.refreshToken);
    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ accessToken: string; user: AuthUser }> {
    const result = await this.authService.login(dto);
    this.setRefreshCookie(response, result.refreshToken);
    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  forgotPassword(@Body() dto: ForgotPasswordDto): Promise<{ status: 'ok' }> {
    return this.authService.requestPasswordReset(dto.email);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  resetPassword(@Body() dto: ResetPasswordDto): Promise<{ status: 'ok' }> {
    return this.authService.resetPassword(dto.token, dto.password);
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  verifyEmail(@Body() dto: VerifyEmailDto): Promise<{ status: 'ok' }> {
    return this.authService.verifyEmail(dto.token);
  }

  @Post('resend-verification')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  resendVerification(
    @Body() dto: ResendVerificationDto,
  ): Promise<{ status: 'ok' }> {
    return this.authService.resendVerificationEmail(dto.email);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ accessToken: string; user: AuthUser }> {
    const refreshToken = request.cookies?.[REFRESH_COOKIE_NAME];
    if (typeof refreshToken !== 'string' || refreshToken.length === 0) {
      throw new BadRequestException('Refresh token is required');
    }

    const result = await this.authService.refresh(refreshToken);
    this.setRefreshCookie(response, result.refreshToken);
    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ status: 'ok' }> {
    const refreshToken = request.cookies?.[REFRESH_COOKIE_NAME];
    if (typeof refreshToken === 'string' && refreshToken.length > 0) {
      await this.authService.logout(refreshToken);
    }
    response.clearCookie(REFRESH_COOKIE_NAME, {
      path: '/api/v1/auth',
      httpOnly: true,
      secure: this.configService.get('COOKIE_SECURE', { infer: true }),
      sameSite: this.configService.get('COOKIE_SAME_SITE', { infer: true }),
      domain: this.configService.get('COOKIE_DOMAIN', { infer: true }),
    });
    return { status: 'ok' };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(
    @CurrentUser() user: { id: string; email: string } | undefined,
  ): Promise<AuthUser> {
    if (!user) {
      throw new BadRequestException('Authenticated user is required');
    }
    return this.authService.me(user.id);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  async updateProfile(
    @CurrentUser() user: { id: string } | undefined,
    @Body() dto: UpdateProfileDto,
  ): Promise<AuthUser> {
    if (!user) {
      throw new BadRequestException('Authenticated user is required');
    }
    return this.authService.updateProfile(user.id, dto.name);
  }

  private setRefreshCookie(response: Response, refreshToken: string): void {
    response.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: this.configService.get('COOKIE_SECURE', { infer: true }),
      sameSite: this.configService.get('COOKIE_SAME_SITE', { infer: true }),
      path: '/api/v1/auth',
      domain: this.configService.get('COOKIE_DOMAIN', { infer: true }),
      maxAge:
        this.configService.get('REFRESH_TOKEN_TTL_SECONDS', { infer: true }) *
        1000,
    });
  }

  private clearOAuthStateCookie(response: Response): void {
    response.clearCookie(OAUTH_STATE_COOKIE_NAME, {
      httpOnly: true,
      secure: this.configService.get('COOKIE_SECURE', { infer: true }),
      sameSite: 'lax',
      path: '/api/v1/auth/google/callback',
    });
  }

  private matchesOAuthState(state: string, cookieState: unknown): boolean {
    if (typeof cookieState !== 'string') {
      return false;
    }
    const stateBytes = Buffer.from(state);
    const cookieBytes = Buffer.from(cookieState);
    return (
      stateBytes.length === cookieBytes.length &&
      timingSafeEqual(stateBytes, cookieBytes)
    );
  }
}
