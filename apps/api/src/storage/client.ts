import { appEnv } from '../config/env.js';

export function storageStatus(): 'configured' | 'missing' {
  return appEnv.STORAGE_BUCKET && appEnv.STORAGE_REGION && appEnv.STORAGE_ENDPOINT ? 'configured' : 'missing';
}

export async function createSignedUploadUrl(key: string): Promise<{ url: string; expiresIn: number }> {
  // TODO: replace with AWS SDK v3 S3 presigner implementation.
  return { url: `${appEnv.STORAGE_ENDPOINT}/upload/${encodeURIComponent(key)}`, expiresIn: 900 };
}

export async function createSignedDownloadUrl(key: string): Promise<{ url: string; expiresIn: number }> {
  // TODO: replace with AWS SDK v3 S3 presigner implementation.
  return { url: `${appEnv.STORAGE_ENDPOINT}/download/${encodeURIComponent(key)}`, expiresIn: 900 };
}
