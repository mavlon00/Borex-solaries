import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../database/prisma.service';
import { EngineeringAdminGuard } from './admin.guard';

function contextFor(userId: string) {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ user: { id: userId } }),
    }),
  } as never;
}

describe('EngineeringAdminGuard', () => {
  it('allows an ADMIN role', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn(async () => ({ role: 'ADMIN' })),
      },
    };
    const guard = new EngineeringAdminGuard(
      prisma as unknown as PrismaService,
    );

    await expect(guard.canActivate(contextFor('admin-id'))).resolves.toBe(
      true,
    );
  });

  it('rejects a USER role', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn(async () => ({ role: 'USER' })),
      },
    };
    const guard = new EngineeringAdminGuard(
      prisma as unknown as PrismaService,
    );

    await expect(
      guard.canActivate(contextFor('user-id')),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
