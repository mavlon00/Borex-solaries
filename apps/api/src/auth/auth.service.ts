import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';

import { EnvironmentVariables } from '../config/environment';
import { PrismaService } from '../database/prisma.service';
import { LoginDto } from './dtos/login.dto';
import { RegisterDto } from './dtos/register.dto';
import { PasswordService } from './password.service';
import { EmailService } from './email.service';
import { normalizeEmail } from './email-normalization';
import { SessionService } from './session.service';
import { TokenService } from './token.service';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly sessionService: SessionService,
    private readonly tokenService: TokenService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService<EnvironmentVariables, true>,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const email = normalizeEmail(dto.email);
    const passwordHash = await this.passwordService.hash(dto.password);

    let user: AuthUser;
    let session: { refreshToken: string };
    try {
      const result = await this.prisma.$transaction(async (transaction) => {
        const createdUser = await transaction.user.create({
          data: {
            email,
            normalizedEmail: email,
            name: dto.name.trim(),
            passwordHash,
          },
          select: {
            id: true,
            email: true,
            name: true,
            createdAt: true,
          },
        });
        const createdSession =
          await this.sessionService.createForTransaction(
            transaction,
            createdUser.id,
          );
        return { user: createdUser, session: createdSession };
      });
      user = result.user;
      session = result.session;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }
      throw error;
    }

    const accessToken = await this.tokenService.signAccessToken(user);
    return {
      accessToken,
      refreshToken: session.refreshToken,
      user,
    };
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const email = normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({
      where: { normalizedEmail: email },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        passwordHash: true,
      },
    });

    const passwordMatches = user?.passwordHash
      ? await this.passwordService.verify(dto.password, user.passwordHash)
      : await this.passwordService.verifyDummy(dto.password);

    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issueForUser({
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
    });
  }

  async refresh(refreshToken: string): Promise<AuthResponse> {
    const rotated = await this.sessionService.rotate(refreshToken);
    const accessToken = await this.tokenService.signAccessToken(rotated.user);
    return {
      accessToken,
      refreshToken: rotated.refreshToken,
      user: rotated.user,
    };
  }

  async logout(refreshToken: string): Promise<void> {
    await this.sessionService.revoke(refreshToken);
  }

  async me(userId: string): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid access token');
    }
    return user;
  }

  async updateProfile(
    userId: string,
    name: string,
  ): Promise<AuthUser> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { name: name.trim() },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
      },
    });
    return user;
  }

  async requestPasswordReset(email: string): Promise<{ status: 'ok' }> {
    if (!this.emailService.isConfigured()) {
      throw new ServiceUnavailableException(
        'Password reset email service is unavailable',
      );
    }

    const normalizedEmail = normalizeEmail(email);
    const user = await this.prisma.user.findUnique({
      where: { normalizedEmail },
      select: { id: true },
    });
    if (user) {
      const token = randomBytes(32).toString('base64url');
      const tokenHash = this.hashResetToken(token);
      await this.prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      await this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });
      const resetBaseUrl = this.configService.get('PASSWORD_RESET_URL', {
        infer: true,
      });
      const resetUrl = `${resetBaseUrl}?token=${encodeURIComponent(token)}`;
      try {
        await this.emailService.sendPasswordReset(normalizedEmail, resetUrl);
      } catch (error) {
        this.logger.error(
          'Password reset email delivery failed',
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
    return { status: 'ok' };
  }

  async resetPassword(token: string, password: string): Promise<{ status: 'ok' }> {
    const tokenHash = this.hashResetToken(token);
    const now = new Date();
    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });
    if (
      !resetToken ||
      resetToken.usedAt ||
      resetToken.expiresAt <= now
    ) {
      throw new BadRequestException('Reset token is invalid or expired');
    }

    const passwordHash = await this.passwordService.hash(password);
    await this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.passwordResetToken.updateMany({
        where: {
          id: resetToken.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });
      if (consumed.count !== 1) {
        throw new BadRequestException('Reset token is invalid or expired');
      }

      await transaction.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash },
      });
      await transaction.authSession.updateMany({
        where: { userId: resetToken.userId, revokedAt: null },
        data: { revokedAt: now },
      });
    });
    return { status: 'ok' };
  }

  private async issueForUser(user: AuthUser): Promise<AuthResponse> {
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

  private hashResetToken(token: string): string {
    return createHash('sha256').update(token).digest('base64url');
  }
}
