import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  InternalAccessAuditAction,
  InternalAccessRole,
  Prisma,
  UserRole,
} from '@prisma/client';

import { normalizeEmail } from '../auth/email-normalization';
import { PrismaService } from '../database/prisma.service';
import { GrantInternalAccessDto } from './dtos/grant-internal-access.dto';

@Injectable()
export class InternalAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<{
    grants: unknown[];
    audit: unknown[];
  }> {
    const [grants, audit] = await Promise.all([
      this.prisma.internalAccessGrant.findMany({
        include: {
          user: { select: { id: true, email: true, name: true } },
          grantedBy: { select: { id: true, email: true, name: true } },
          revokedBy: { select: { id: true, email: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.internalAccessAudit.findMany({
        include: {
          actor: { select: { id: true, email: true, name: true } },
          target: { select: { id: true, email: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
    ]);
    return { grants, audit };
  }

  async grant(
    actorId: string,
    dto: GrantInternalAccessDto,
  ): Promise<unknown> {
    if (dto.role === InternalAccessRole.SUPER_ADMIN) {
      throw new UnprocessableEntityException(
        'Super administrator access cannot be granted through this endpoint',
      );
    }

    const expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;
    if (expiresAt && expiresAt <= new Date()) {
      throw new UnprocessableEntityException(
        'Internal access expiry must be in the future',
      );
    }

    const target = await this.prisma.user.findUnique({
      where: { normalizedEmail: normalizeEmail(dto.email) },
      select: { id: true, role: true },
    });
    if (!target) {
      throw new NotFoundException('A registered account with that email was not found');
    }
    if (target.role !== UserRole.USER) {
      throw new ConflictException(
        'Internal access cannot be assigned to an existing administrator account',
      );
    }

    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const now = new Date();
          const expired = await transaction.internalAccessGrant.findMany({
            where: {
              userId: target.id,
              revokedAt: null,
              expiresAt: { lte: now },
            },
            select: { id: true, role: true, expiresAt: true },
          });
          for (const grant of expired) {
            const expiredAt = grant.expiresAt ?? now;
            await transaction.internalAccessGrant.update({
              where: { id: grant.id },
              data: { revokedAt: expiredAt },
            });
            await transaction.internalAccessAudit.create({
              data: {
                grantId: grant.id,
                targetId: target.id,
                role: grant.role,
                action: InternalAccessAuditAction.EXPIRED,
                createdAt: expiredAt,
              },
            });
          }

          const existing = await transaction.internalAccessGrant.findFirst({
            where: {
              userId: target.id,
              revokedAt: null,
            },
            select: { id: true },
          });
          if (existing) {
            throw new ConflictException(
              'This account already has an active internal access grant',
            );
          }

          const grant = await transaction.internalAccessGrant.create({
            data: {
              userId: target.id,
              role: dto.role,
              grantedByUserId: actorId,
              expiresAt,
            },
          });
          await transaction.internalAccessAudit.create({
            data: {
              grantId: grant.id,
              actorId,
              targetId: target.id,
              role: grant.role,
              action: InternalAccessAuditAction.GRANTED,
            },
          });
          return grant;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2002' || error.code === 'P2034')
      ) {
        throw new ConflictException(
          'This account already has an active internal access grant',
        );
      }
      throw error;
    }
  }

  async revoke(
    actorId: string,
    grantId: string,
  ): Promise<{ status: 'revoked' | 'expired' }> {
    let status: 'revoked' | 'expired' = 'revoked';
    try {
      await this.prisma.$transaction(
        async (transaction) => {
          const grant = await transaction.internalAccessGrant.findUnique({
            where: { id: grantId },
          });
          if (!grant || grant.revokedAt) {
            throw new NotFoundException('Active internal access grant not found');
          }

          const now = new Date();
          if (grant.expiresAt && grant.expiresAt <= now) {
            await transaction.internalAccessGrant.update({
              where: { id: grant.id },
              data: { revokedAt: grant.expiresAt },
            });
            await transaction.internalAccessAudit.create({
              data: {
                grantId: grant.id,
                targetId: grant.userId,
                role: grant.role,
                action: InternalAccessAuditAction.EXPIRED,
                createdAt: grant.expiresAt,
              },
            });
            status = 'expired';
            return;
          }

          await transaction.internalAccessGrant.update({
            where: { id: grant.id },
            data: { revokedAt: now, revokedByUserId: actorId },
          });
          await transaction.internalAccessAudit.create({
            data: {
              grantId: grant.id,
              actorId,
              targetId: grant.userId,
              role: grant.role,
              action: InternalAccessAuditAction.REVOKED,
            },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      return { status };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ConflictException('The access grant changed; reload and try again');
      }
      throw error;
    }
  }
}
