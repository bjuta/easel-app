export type MediaAssetStatus = 'active' | 'archived' | 'deleted' | 'failed';
export type MediaAssetSourceType = 'upload' | 'generated' | 'specimen_preview' | 'template_thumbnail' | 'external';
export type MediaAssetType = 'image' | 'logo' | 'preview' | 'thumbnail' | 'export' | 'document';

export type MediaAsset = {
  id: string;
  organization_id: string;
  brand_id?: string | null;
  uploaded_by_user_id?: string | null;
  source_type: MediaAssetSourceType;
  asset_type: MediaAssetType;
  file_name: string;
  original_file_name: string;
  mime_type: string;
  size_bytes: number;
  width?: number | null;
  height?: number | null;
  storage_provider: 'local' | 's3' | 'lightsail' | 'r2' | 'wordpress_legacy';
  storage_key: string;
  public_url: string;
  thumbnail_url?: string | null;
  preview_url?: string | null;
  alt_text?: string | null;
  tags?: string[];
  usage_count?: number;
  status: MediaAssetStatus;
  created_at: string;
  updated_at: string;
  metadata?: Record<string, unknown>;
};

export type MediaUploadResponse = { asset: MediaAsset };
export type MediaListResponse = { items: MediaAsset[]; total: number };
export type MediaUploadError =
  | 'unsupported_file_type'
  | 'file_too_large'
  | 'empty_file'
  | 'upload_failed'
  | 'asset_not_found';
