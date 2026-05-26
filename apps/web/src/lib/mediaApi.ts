import type { MediaAsset, MediaListResponse, MediaUploadResponse } from '@easel/shared';

export const mediaApi = {
  async upload(file: File, options: { organization_id: string; brand_id?: string; asset_type?: string; source_type?: string; tags?: string[] }) {
    console.info('[Easel Media] uploading file', { name: file.name, type: file.type, size: file.size, organizationId: options.organization_id });
    const form = new FormData();
    form.append('file', file);
    form.append('organization_id', options.organization_id);
    form.append('asset_type', options.asset_type || 'image');
    form.append('source_type', options.source_type || 'upload');
    if (options.brand_id) form.append('brand_id', options.brand_id);
    if (options.tags?.length) form.append('tags', JSON.stringify(options.tags));
    const uploadUrl = '/api/media/upload';
    console.info('[Easel Media] upload URL /api/media/upload');
    const res = await fetch(uploadUrl, { method: 'POST', body: form });
    if (!res.ok) {
      let serverMessage = 'upload_failed';
      try {
        const payload = await res.json() as { message?: string; error?: string };
        serverMessage = payload.message || payload.error || serverMessage;
      } catch {
        // ignore parse errors
      }
      throw new Error(serverMessage);
    }
    const data = (await res.json()) as MediaUploadResponse;
    console.info('[Easel Media] upload complete', { assetId: data.asset.id });
    return data;
  },
  async list(params: Record<string, string | undefined>) {
    console.info('[Easel Media] loading library');
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k,v])=> v && q.set(k,v));
    const res = await fetch(`/api/media?${q.toString()}`);
    return (await res.json()) as MediaListResponse;
  },
  async get(id: string) { return (await (await fetch(`/api/media/${id}`)).json()) as { asset: MediaAsset }; },
  async archive(id: string) { console.info('[Easel Media] archive asset', { assetId: id }); return (await (await fetch(`/api/media/${id}/archive`, { method: 'POST' })).json()) as { asset: MediaAsset }; },
  async update(_id: string, _patch: Partial<MediaAsset>) { throw new Error('not_implemented_phase_06'); }
};
