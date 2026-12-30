import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';

import { EnvironmentVariables } from '../config/environment';

export type ProfilePhotoType = 'image/jpeg' | 'image/png' | 'image/webp';

@Injectable()
export class ProfilePhotoStorage {
  private readonly client: S3Client | null;
  private readonly bucketName: string | undefined;

  constructor(
    config: ConfigService<EnvironmentVariables, true>,
  ) {
    const accountId = config.get('R2_ACCOUNT_ID', { infer: true });
    const accessKeyId = config.get('R2_ACCESS_KEY_ID', { infer: true });
    const secretAccessKey = config.get('R2_SECRET_ACCESS_KEY', { infer: true });
    this.bucketName = config.get('R2_BUCKET_NAME', { infer: true });

    this.client =
      accountId && accessKeyId && secretAccessKey
        ? new S3Client({
            region: 'auto',
            endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
            credentials: { accessKeyId, secretAccessKey },
          })
        : null;
  }

  async save(
    bytes: Buffer,
    contentType: ProfilePhotoType,
  ): Promise<string> {
    const { client, bucketName } = this.requireStorage();
    const extension =
      contentType === 'image/jpeg'
        ? 'jpg'
        : contentType === 'image/png'
          ? 'png'
          : 'webp';
    const key = `profile-photos/${randomUUID()}.${extension}`;
    await client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: bytes,
        ContentLength: bytes.length,
        ContentType: contentType,
        CacheControl: 'private, max-age=3600',
      }),
    );
    return key;
  }

  async createReadUrl(key: string): Promise<string> {
    const { client, bucketName } = this.requireStorage();
    return getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
      }),
      { expiresIn: 300 },
    );
  }

  async remove(key: string): Promise<void> {
    const { client, bucketName } = this.requireStorage();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      }),
    );
  }

  private requireStorage(): { client: S3Client; bucketName: string } {
    if (!this.client || !this.bucketName) {
      throw new ServiceUnavailableException(
        'Profile photo storage is not configured',
      );
    }
    return { client: this.client, bucketName: this.bucketName };
  }
}
