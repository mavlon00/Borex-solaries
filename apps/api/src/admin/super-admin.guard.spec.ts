import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../database/prisma.service';
import { SuperAdminGuard } from './super-admin.guard';

function contextFor(id?: string): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ user: id ? { id, email: 'person@example.com' } : undefined }),
    }),
  } as ExecutionContext;
}

function createGuard(role: string | null) {
  const prisma = {
    user: {
      findUnique: vi.fn(async () => (role ? { role } : null)),
    },
  } as unknown as PrismaService;
  return { guard: new SuperAdminGuard(prisma), prisma };
}

describe('SuperAdminGuard', () => {
  it('allows only a SUPER_ADMIN account', async () => {
    const { guard } = createGuard('SUPER_ADMIN');

    await expect(guard.canActivate(contextFor('owner-id'))).resolves.toBe(true);
  });

  it.each(['ADMIN', 'USER'])('rejects the legacy/current %s role', async (role) => {
    const { guard } = createGuard(role);

    await expect(guard.canActivate(contextFor('account-id'))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rejects unauthenticated requests before querying the database', async () => {
    const { guard, prisma } = createGuard(null);

    await expect(guard.canActivate(contextFor())).rejects.toThrow(
      'Authentication required',
    );
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });
});
