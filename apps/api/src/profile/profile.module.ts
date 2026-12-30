import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ProfilePhotoController } from './profile-photo.controller';
import { ProfilePhotoService } from './profile-photo.service';
import { ProfilePhotoStorage } from './profile-photo.storage';

@Module({
  imports: [AuthModule],
  controllers: [ProfilePhotoController],
  providers: [ProfilePhotoService, ProfilePhotoStorage],
})
export class ProfileModule {}
