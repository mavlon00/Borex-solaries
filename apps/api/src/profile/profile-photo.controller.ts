import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  UnprocessableEntityException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProfilePhotoService } from './profile-photo.service';

const MAX_PROFILE_PHOTO_SIZE = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

@Controller('account/profile-photo')
@UseGuards(JwtAuthGuard)
export class ProfilePhotoController {
  constructor(private readonly photos: ProfilePhotoService) {}

  @Get()
  getPhoto(
    @CurrentUser() user: { id: string } | undefined,
  ): Promise<{ photoUrl: string | null }> {
    return this.photos.getPhotoUrl(user!.id);
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_PROFILE_PHOTO_SIZE, files: 1 },
      fileFilter: (_request, file, callback) => {
        if (!ACCEPTED_IMAGE_TYPES.has(file.mimetype)) {
          callback(
            new UnprocessableEntityException(
              'Use a valid JPEG, PNG, or WebP image',
            ),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  upload(
    @CurrentUser() user: { id: string } | undefined,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.photos.upload(user!.id, file);
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  remove(
    @CurrentUser() user: { id: string } | undefined,
  ): Promise<{ cleanupPending: boolean }> {
    return this.photos.remove(user!.id);
  }
}
