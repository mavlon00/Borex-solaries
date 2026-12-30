import { NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../database/prisma.service';
import { ProfilePhotoStorage } from './profile-photo.storage';
import { ProfilePhotoService } from './profile-photo.service';

function createService(existingKey: string | null = 'profile-photos/old.webp') {
  const tx = {
    user: {
      findUnique: vi.fn(async () => ({ profilePhotoKey: existingKey })),
      update: vi.fn(async () => undefined),
    },
  };
  const prisma = {
    user: {
      findUnique: vi.fn(async () => ({ profilePhotoKey: existingKey })),
    },
    $transaction: vi.fn(
      async (operation: (transaction: typeof tx) => unknown) => operation(tx),
    ),
  } as unknown as PrismaService;
  const storage = {
    save: vi.fn(async () => 'profile-photos/new.png'),
    createReadUrl: vi.fn(async (key: string) => `https://r2.example/${key}?signed=1`),
    remove: vi.fn(async () => undefined),
  } as unknown as ProfilePhotoStorage;
  return { service: new ProfilePhotoService(prisma, storage), prisma, storage, tx };
}

describe('ProfilePhotoService', () => {
  it('validates PNG bytes, persists only a generated key, and cleans up the prior photo', async () => {
    const { service, storage, tx } = createService();
    const pngHeader = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    const result = await service.upload('user-id', {
      buffer: pngHeader,
      size: pngHeader.length,
      mimetype: 'image/png',
    } as Express.Multer.File);

    expect(result).toEqual({
      photoUrl: 'https://r2.example/profile-photos/new.png?signed=1',
      cleanupPending: false,
    });
    expect(storage.save).toHaveBeenCalledWith(pngHeader, 'image/png');
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: 'user-id' },
      data: { profilePhotoKey: 'profile-photos/new.png' },
    });
    expect(storage.remove).toHaveBeenCalledWith('profile-photos/old.webp');
  });

  it('rejects image data that does not match its claimed type', async () => {
    const { service, storage } = createService();

    await expect(
      service.upload('user-id', {
        buffer: Buffer.from('not an image'),
        size: 12,
        mimetype: 'image/png',
      } as Express.Multer.File),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(storage.save).not.toHaveBeenCalled();
  });

  it('rejects photos larger than five megabytes', async () => {
    const { service, storage } = createService();

    await expect(
      service.upload('user-id', {
        buffer: Buffer.alloc(0),
        size: 5 * 1024 * 1024 + 1,
        mimetype: 'image/png',
      } as Express.Multer.File),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(storage.save).not.toHaveBeenCalled();
  });

  it('returns a short-lived URL for the current server-stored object key', async () => {
    const { service, storage } = createService();

    await expect(service.getPhotoUrl('user-id')).resolves.toEqual({
      photoUrl: 'https://r2.example/profile-photos/old.webp?signed=1',
    });
    expect(storage.createReadUrl).toHaveBeenCalledWith(
      'profile-photos/old.webp',
    );
  });

  it('removes the stored key and object without accepting a client path', async () => {
    const { service, storage, tx } = createService();

    await expect(service.remove('user-id')).resolves.toEqual({
      cleanupPending: false,
    });
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: 'user-id' },
      data: { profilePhotoKey: null },
    });
    expect(storage.remove).toHaveBeenCalledWith('profile-photos/old.webp');
  });

  it('rejects accounts that no longer exist', async () => {
    const { service, prisma } = createService();
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null as never);

    await expect(service.getPhotoUrl('deleted-user')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
