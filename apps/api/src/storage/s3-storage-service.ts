import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { PresignedUploadInput, PresignedUploadResult, StorageService, StorageStatus } from './storage-service.js';

type S3Config = {
  bucket: string;
  region: string;
  endpoint?: string;
  forcePathStyle: boolean;
  accessKeyId: string;
  secretAccessKey: string;
};

export class S3StorageService implements StorageService {
  private readonly s3Client: S3Client;

  constructor(private readonly config: S3Config) {
    this.s3Client = new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      forcePathStyle: config.forcePathStyle,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey
      }
    });
  }

  async createPresignedUploadUrl(input: PresignedUploadInput): Promise<PresignedUploadResult> {
    const expiresAt = new Date(Date.now() + input.expiresInSeconds * 1000).toISOString();
    const command = new PutObjectCommand({
      Bucket: this.config.bucket,
      Key: input.key,
      ContentType: input.contentType,
      ContentLength: input.sizeBytes
    });

    const url = await getSignedUrl(this.s3Client, command, { expiresIn: input.expiresInSeconds });

    return {
      url,
      method: 'PUT',
      headers: { 'Content-Type': input.contentType, 'Content-Length': String(input.sizeBytes) },
      expiresAt
    };
  }

  async deleteObject(_storageKey: string): Promise<void> {}

  async getStorageStatus(): Promise<StorageStatus> {
    return 'configured';
  }
}
