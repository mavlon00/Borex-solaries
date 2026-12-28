import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../database/prisma.service';
import { NoteService } from './note.service';

describe('NoteService ownership and concurrency', () => {
  it('scopes list and update operations to the authenticated user', async () => {
    const findMany = vi.fn(async () => []);
    const findFirst = vi.fn(async () => null);
    const service = new NoteService({
      note: { findMany, findFirst },
    } as unknown as PrismaService);

    await service.findAll('user-a');
    await expect(
      service.update('user-a', 'note-b', {
        title: 'Unauthorized',
        expectedVersion: 1,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(findMany).toHaveBeenCalledWith({
      where: { userId: 'user-a' },
      orderBy: { updatedAt: 'desc' },
    });
    expect(findFirst).toHaveBeenCalledWith({
      where: { id: 'note-b', userId: 'user-a' },
      select: { version: true },
    });
  });

  it('rejects stale note versions without overwriting', async () => {
    const updateMany = vi.fn(async () => ({ count: 0 }));
    const service = new NoteService({
      note: {
        findFirst: vi.fn(async () => ({ version: 2 })),
        updateMany,
      },
    } as unknown as PrismaService);

    await expect(
      service.update('user-a', 'note-a', {
        content: 'Stale edit',
        expectedVersion: 1,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(updateMany).not.toHaveBeenCalled();
  });
});
