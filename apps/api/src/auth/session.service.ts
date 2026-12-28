import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { createHash, randomBytes, randomUUID } from 'node:crypto';

import { EnvironmentVariables } from '../config/environment';
import { PrismaService } from '../database/prisma.service';

export interface SessionResult {
  refreshToken: string;
  expiresAt: Date;
  familyId: string;
}

export interface RotatedSession {
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    createdAt: Date;
  };
}

@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<EnvironmentVariables, true>,
  ) {}

  async create(userId: string): Promise<SessionResult> {
    return this.createForTransaction(this.prisma, userId);
  }

  async createForTransaction(
    transaction: Prisma.TransactionClient,
    userId: string,
  ): Promise<SessionResult> {
    const refreshToken = randomBytes(48).toString('base64url');
    const familyId = randomUUID();
    const expiresAt = new Date(
      Date.now() +
        this.configService.get('REFRESH_TOKEN_TTL_SECONDS', { infer: true }) *
          1000,
    );

    await transaction.authSession.create({
      data: {
        userId,
        familyId,
        refreshTokenHash: this.hash(refreshToken),
        expiresAt,
      },
    });

    return { refreshToken, expiresAt, familyId };
  }

  async rotate(refreshToken: string): Promise<RotatedSession> {
    const refreshTokenHash = this.hash(refreshToken);
    const session = await this.prisma.authSession.findUnique({
      where: { refreshTokenHash },
      include: { user: true },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const sessionUser = session.user;
    if (!sessionUser) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const resolvedSessionUser = sessionUser;

    if (session.revokedAt) {
      if (session.replacedAt) {
        await this.revokeFamily(session.familyId);
      }
      throw new UnauthorizedException('Invalid refresh token');
    }

    const now = new Date();
    if (session.expiresAt <= now) {
      await this.prisma.authSession.update({
        where: { id: session.id },
        data: { revokedAt: now },
      });
      throw new UnauthorizedException('Invalid refresh token');
    }

    const nextToken = randomBytes(48).toString('base64url');
    const nextExpiresAt = new Date(
      Date.now() +
        this.configService.get('REFRESH_TOKEN_TTL_SECONDS', { infer: true }) *
          1000,
    );

    const result = await this.prisma.$transaction(async (transaction) => {
      const rotated = await transaction.authSession.updateMany({
        where: {
          id: session.id,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: {
          revokedAt: now,
          replacedAt: now,
        },
      });

      if (rotated.count !== 1) {
        const current = await transaction.authSession.findUnique({
          where: { id: session.id },
        });
        if (current?.revokedAt && current.replacedAt) {
          await transaction.authSession.updateMany({
            where: {
              familyId: session.familyId,
              revokedAt: null,
            },
            data: { revokedAt: now },
          });
          return { reuseDetected: true as const };
        }
        return { reuseDetected: false as const };
      }

      await transaction.authSession.create({
        data: {
          userId: session.userId,
          familyId: session.familyId,
          refreshTokenHash: this.hash(nextToken),
          expiresAt: nextExpiresAt,
        },
      });

      return {
        reuseDetected: false as const,
        user: resolvedSessionUser,
      };
    });

    if (
      result.reuseDetected ||
      !('user' in result) ||
      !result.user
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return {
      refreshToken: nextToken,
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
        createdAt: result.user.createdAt,
      },
    };
  }

  async revoke(refreshToken: string): Promise<void> {
    await this.prisma.authSession.updateMany({
      where: {
        refreshTokenHash: this.hash(refreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.prisma.authSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async revokeFamily(familyId: string): Promise<void> {
    await this.prisma.authSession.updateMany({
      where: {
        familyId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('base64url');
  }
}
