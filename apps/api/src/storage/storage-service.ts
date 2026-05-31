export type StorageStatus = 'missing' | 'configured' | 'reachable' | 'unreachable';

export type PresignedUploadInput = {
  key: string;
  contentType: string;
  sizeBytes: number;
  expiresInSeconds: number;
};

export type PresignedUploadResult = {
  url: string;
  method: 'PUT';
  headers: Record<string, string>;
  expiresAt: string;
};

export interface StorageService {
  createPresignedUploadUrl(input: PresignedUploadInput): Promise<PresignedUploadResult>;
  putBuffer(key: string, buffer: Buffer, contentType: string): Promise<{ url: string }>;
  getBuffer(key: string): Promise<Buffer | null>;
  deleteObject(storageKey: string): Promise<void>;
  getStorageStatus(): Promise<StorageStatus>;
}