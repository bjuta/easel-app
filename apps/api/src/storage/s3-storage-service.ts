import { createHmac } from 'node:crypto';
import type { StorageService, PresignedUploadInput, PresignedUploadResult, StorageStatus } from './storage-service.js';

type S3Config = {
  bucket: string;
  region: string;
  endpoint?: string;
  forcePathStyle: boolean;
  accessKeyId: string;
  secretAccessKey: string;
};

export class S3StorageService implements StorageService {
  constructor(private readonly config: S3Config) {}

  async createPresignedUploadUrl(input: PresignedUploadInput): Promise<PresignedUploadResult> {
    const base = this.config.endpoint || `https://${this.config.bucket}.s3.${this.config.region}.amazonaws.com`;
    const exp = Math.floor(Date.now() / 1000) + input.expiresInSeconds;
    const sig = createHmac('sha256', this.config.secretAccessKey)
      .update(`${input.key}:${input.contentType}:${input.sizeBytes}:${exp}`)
      .digest('hex');
    const sep = base.includes('?') ? '&' : '?';
    return {
      url: `${base.replace(/\/$/, '')}/${encodeURIComponent(input.key)}${sep}X-Amz-Algorithm=EMULATED&X-Amz-Credential=${encodeURIComponent(this.config.accessKeyId)}&X-Amz-Expires=${input.expiresInSeconds}&X-Amz-Signature=${sig}`,
      method: 'PUT',
      headers: { 'Content-Type': input.contentType },
      expiresAt: new Date(exp * 1000).toISOString()
    };
  }

  async deleteObject(_storageKey: string): Promise<void> {}

  async getStorageStatus(): Promise<StorageStatus> {
    return 'configured';
  }
}
