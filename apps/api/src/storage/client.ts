import { appEnv } from '../config/env.js';
import { S3StorageService } from './s3-storage-service.js';
import type { StorageService, StorageStatus } from './storage-service.js';

const parseBool = (value: string) => ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());

const isS3Configured = () =>
  appEnv.STORAGE_DRIVER === 's3' &&
  Boolean(appEnv.STORAGE_BUCKET) &&
  Boolean(appEnv.STORAGE_REGION) &&
  Boolean(appEnv.AWS_ACCESS_KEY_ID) &&
  Boolean(appEnv.AWS_SECRET_ACCESS_KEY);

let service: StorageService | null = null;

export function getStorageService(): StorageService | null {
  if (service) return service;
  if (!isS3Configured()) return null;
  service = new S3StorageService({
    bucket: appEnv.STORAGE_BUCKET,
    region: appEnv.STORAGE_REGION,
    endpoint: appEnv.STORAGE_ENDPOINT || undefined,
    forcePathStyle: parseBool(appEnv.STORAGE_FORCE_PATH_STYLE),
    accessKeyId: appEnv.AWS_ACCESS_KEY_ID,
    secretAccessKey: appEnv.AWS_SECRET_ACCESS_KEY
  });
  return service;
}

export async function getStorageStatus(): Promise<StorageStatus> {
  const svc = getStorageService();
  if (!svc) return 'missing';
  if (appEnv.STORAGE_DRIVER !== 's3') return 'configured';
  return svc.getStorageStatus();
}

export function getStorageDriverStatus(): 's3' | 'local' | 'missing' {
  if (!appEnv.STORAGE_DRIVER) return 'missing';
  if (appEnv.STORAGE_DRIVER === 's3') return 's3';
  return 'local';
}
