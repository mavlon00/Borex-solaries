import {
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';

import { PrismaService } from '../database/prisma.service';
import {
  ProfilePhotoStorage,
  ProfilePhotoType,
} from './profile-photo.storage';

const MAX_PROFILE_PHOTO_SIZE = 5 * 1024 * 1024;

@Injectable()
export class ProfilePhotoService {
  private readonly logger = new Logger(ProfilePhotoService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: ProfilePhotoStorage,
  ) {}

  async getPhotoUrl(userId: string): Promise<{ photoUrl: string | null }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { profilePhotoKey: true },
    });
    if (!user) {
      throw new NotFoundException('Account not found');
    }
    return {
      photoUrl: user.profilePhotoKey
        ? await this.storage.createReadUrl(user.profilePhotoKey)
        : null,
    };
  }

  async upload(
    userId: string,
    file: Express.Multer.File | undefined,
  ): Promise<{ photoUrl: string; cleanupPending: boolean }> {
    if (!file) {
      throw new UnprocessableEntityException('Select a profile image to upload');
    }
    if (file.size > MAX_PROFILE_PHOTO_SIZE) {
      throw new UnprocessableEntityException(
        'Profile images must be 5 MB or smaller',
      );
    }

    const contentType = this.detectContentType(file.buffer);
    if (!contentType || contentType !== file.mimetype) {
      throw new UnprocessableEntityException(
        'Use a valid JPEG, PNG, or WebP image',
      );
    }

    const key = await this.storage.save(file.buffer, contentType);
    let previousKey: string | null = null;
    try {
      previousKey = await this.prisma.$transaction(async (transaction) => {
        const user = await transaction.user.findUnique({
          where: { id: userId },
          select: { profilePhotoKey: true },
        });
        if (!user) {
          throw new NotFoundException('Account not found');
        }
        await transaction.user.update({
          where: { id: userId },
          data: { profilePhotoKey: key },
        });
        return user.profilePhotoKey;
      });
    } catch (error) {
      try {
        await this.storage.remove(key);
      } catch {
        this.logger.warn(
          JSON.stringify({ event: 'profile.photo_upload_orphan_cleanup_failed' }),
        );
      }
      throw error;
    }

    const cleanupPending = previousKey
      ? await this.removePreviousObject(previousKey)
      : false;
    return {
      photoUrl: await this.storage.createReadUrl(key),
      cleanupPending,
    };
  }

  async remove(userId: string): Promise<{ cleanupPending: boolean }> {
    const oldKey = await this.prisma.$transaction(async (transaction) => {
      const user = await transaction.user.findUnique({
        where: { id: userId },
        select: { profilePhotoKey: true },
      });
      if (!user) {
        throw new NotFoundException('Account not found');
      }
      await transaction.user.update({
        where: { id: userId },
        data: { profilePhotoKey: null },
      });
      return user.profilePhotoKey;
    });
    const cleanupPending = oldKey
      ? await this.removePreviousObject(oldKey)
      : false;
    return { cleanupPending };
  }

  private detectContentType(bytes: Buffer): ProfilePhotoType | null {
    if (
      bytes.length >= 8 &&
      bytes.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      )
    ) {
      return 'image/png';
    }
    if (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    ) {
      return 'image/jpeg';
    }
    if (
      bytes.length >= 12 &&
      bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP'
    ) {
      return 'image/webp';
    }
    return null;
  }

  private async removePreviousObject(key: string): Promise<boolean> {
    try {
      await this.storage.remove(key);
      return false;
    } catch {
      this.logger.warn(
        JSON.stringify({ event: 'profile.photo_old_object_cleanup_failed' }),
      );
      return true;
    }
  }
}
