import {
  ConflictException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CodeChallengeMethod, OAuth2Client } from 'google-auth-library';
import { createHash, randomBytes } from 'node:crypto';

import { EnvironmentVariables } from '../config/environment';
import { PrismaService } from '../database/prisma.service';
import { normalizeEmail } from './email-normalization';
import { SessionService } from './session.service';
import { TokenService } from './token.service';
import { AuthResponse } from './auth.service';

export const OAUTH_STATE_TTL_SECONDS = 600;

@Injectable()
export class GoogleAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessionService: SessionService,
    private readonly tokenService: TokenService,
    private readonly configService: ConfigService<EnvironmentVariables, true>,
  ) {}

  isConfigured(): boolean {
    const clientId = this.configService.get('GOOGLE_CLIENT_ID', { infer: true });
    const clientSecret = this.configService.get('GOOGLE_CLIENT_SECRET', { infer: true });
    const callbackUrl = this.configService.get('GOOGLE_CALLBACK_URL', { infer: true });
    return Boolean(clientId && clientSecret && callbackUrl);
  }

  async createAuthorizationUrl(): Promise<string> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException('Google authentication is not configured');
    }

    const clientId = this.configService.get('GOOGLE_CLIENT_ID', { infer: true })!;
    const clientSecret = this.configService.get('GOOGLE_CLIENT_SECRET', { infer: true })!;
    const callbackUrl = this.configService.get('GOOGLE_CALLBACK_URL', { infer: true })!;
    const state = randomBytes(32).toString('base64url');
    const codeVerifier = randomBytes(48).toString('base64url');
    const codeChallenge = createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');
    const stateHash = createHash('sha256').update(state).digest('base64url');

    await this.prisma.oAuthState.create({
      data: {
        stateHash,
        codeVerifier,
        redirectUri: callbackUrl,
        expiresAt: new Date(Date.now() + OAUTH_STATE_TTL_SECONDS * 1000),
      },
    });

    const client = new OAuth2Client({
      clientId,
      clientSecret,
      redirectUri: callbackUrl,
    });
    return client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'select_account',
      response_type: 'code',
      scope: ['openid', 'email', 'profile'],
      state,
      code_challenge: codeChallenge,
      code_challenge_method: CodeChallengeMethod.S256,
    });
  }

  async completeAuthorization(
    code: string,
    state: string,
  ): Promise<AuthResponse> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException('Google authentication is not configured');
    }

    const stateHash = createHash('sha256').update(state).digest('base64url');
    const now = new Date();
    const oauthState = await this.prisma.oAuthState.findUnique({
      where: { stateHash },
    });
    if (!oauthState || oauthState.consumedAt || oauthState.expiresAt <= now) {
      throw new UnauthorizedException('Google authentication state is invalid or expired');
    }

    const consumed = await this.prisma.oAuthState.updateMany({
      where: {
        stateHash,
        consumedAt: null,
        expiresAt: { gt: now },
      },
      data: { consumedAt: now },
    });
    if (consumed.count !== 1) {
      throw new UnauthorizedException('Google authentication state is invalid or expired');
    }

    const clientId = this.configService.get('GOOGLE_CLIENT_ID', { infer: true })!;
    const clientSecret = this.configService.get('GOOGLE_CLIENT_SECRET', { infer: true })!;
    const client = new OAuth2Client({
      clientId,
      clientSecret,
      redirectUri: oauthState.redirectUri,
    });

    const tokenResponse = await client.getToken({
      code,
      codeVerifier: oauthState.codeVerifier,
    });
    const idToken = tokenResponse.tokens.id_token;
    if (!idToken) {
      throw new UnauthorizedException('Google did not return an ID token');
    }

    const ticket = await client.verifyIdToken({
      idToken,
      audience: clientId,
    });
    const payload = ticket.getPayload();
    if (
      !payload ||
      payload.iss !== 'accounts.google.com' &&
      payload.iss !== 'https://accounts.google.com'
    ) {
      throw new UnauthorizedException('Google identity verification failed');
    }
    if (payload.email_verified !== true || !payload.email) {
      throw new UnauthorizedException('A verified Google email address is required');
    }

    const subject = payload.sub;
    if (!subject) {
      throw new UnauthorizedException('Google subject identifier is missing');
    }

    const email = normalizeEmail(payload.email);
    const existingIdentity = await this.prisma.oAuthIdentity.findUnique({
      where: {
        provider_providerSubject: {
          provider: 'google',
          providerSubject: subject,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            createdAt: true,
          },
        },
      },
    });
    if (existingIdentity) {
      return this.issueForUser(existingIdentity.user);
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { normalizedEmail: email },
      select: { id: true },
    });
    if (existingUser) {
      throw new ConflictException(
        'This email belongs to an existing account. Sign in with email before linking Google.',
      );
    }

    const created = await this.prisma.$transaction(async (transaction) => {
      const user = await transaction.user.create({
        data: {
          email,
          normalizedEmail: email,
          name: typeof payload.name === 'string' && payload.name.trim()
            ? payload.name.trim().slice(0, 80)
            : email,
          passwordHash: null,
          emailVerifiedAt: new Date(),
        },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
        },
      });
      await transaction.oAuthIdentity.create({
        data: {
          userId: user.id,
          provider: 'google',
          providerSubject: subject,
          email,
        },
      });
      return user;
    });
    return this.issueForUser(created);
  }

  private async issueForUser(
    user: { id: string; email: string; name: string; createdAt: Date },
  ): Promise<AuthResponse> {
    const [accessToken, session] = await Promise.all([
      this.tokenService.signAccessToken(user),
      this.sessionService.create(user.id),
    ]);
    return {
      accessToken,
      refreshToken: session.refreshToken,
      user,
    };
  }
}
