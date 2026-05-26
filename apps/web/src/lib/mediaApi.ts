import type { MediaAsset as SharedMediaAsset, MediaListResponse, MediaUploadResponse } from '@easel/shared';

export type MediaAsset = SharedMediaAsset;

export const mediaApi = {
  async upload(file: File, options: { organization_id: string; brand_id?: string; asset_type?: string; source_type?: string; tags?: string[] }) {
    const form = new FormData();
    form.append('file', file);
    form.append('organization_id', options.organization_id);
    form.append('asset_type', options.asset_type || 'image');
    form.append('source_type', options.source_type || 'upload');
    if (options.brand_id) form.append('brand_id', options.brand_id);
    if (options.tags?.length) form.append('tags', JSON.stringify(options.tags));
    const res = await fetch('/api/media/upload', { method: 'POST', body: form });
    if (!res.ok) throw new Error((await res.json()).error || 'upload_failed');
    return (await res.json()) as MediaUploadResponse;
  },
  async list(params: Record<string, string | undefined>) {
    const q = new URLSearchParams(); Object.entries(params).forEach(([k, v]) => v && q.set(k, v));
    return (await (await fetch(`/api/media?${q.toString()}`)).json()) as MediaListResponse;
  },
  async get(id: string) { return (await (await fetch(`/api/media/${id}`)).json()) as { asset: MediaAsset }; },
  async update(id: string, patch: Partial<MediaAsset>) { return (await (await fetch(`/api/media/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) })).json()) as { asset: MediaAsset }; },
  async archive(id: string) { return (await (await fetch(`/api/media/${id}/archive`, { method: 'POST' })).json()) as { asset: MediaAsset }; },
  async delete(id: string) { return (await (await fetch(`/api/media/${id}`, { method: 'DELETE' })).json()) as { ok: true }; },
  async variants(id: string) { return (await (await fetch(`/api/media/${id}/variants`, { method: 'POST' })).json()) as { asset: MediaAsset }; },
  download(id: string) { window.open(`/api/media/${id}/download`, '_blank'); },
};
