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
  deleteObject(storageKey: string): Promise<void>;
  getStorageStatus(): Promise<StorageStatus>;
}
