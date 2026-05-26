import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Express, Request } from 'express';
import multer from 'multer';
import type { MediaAsset, MediaAssetSourceType, MediaAssetType } from '@easel/shared';

const allowedMimes = new Set(['image/jpeg','image/png','image/webp']);
const maxBytes = 25 * 1024 * 1024;

export function registerMediaRoutes(app: Express, repoRoot: string) {
  const dataDir = path.join(repoRoot, 'apps/api/.data');
  const mediaDir = path.join(dataDir, 'media');
  const dbPath = path.join(dataDir, 'media-assets.json');
  fs.mkdirSync(mediaDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });

  const read = (): { items: MediaAsset[] } => fs.existsSync(dbPath) ? JSON.parse(fs.readFileSync(dbPath,'utf8')) : { items: [] };
  const write = (data: { items: MediaAsset[] }) => fs.writeFileSync(dbPath, JSON.stringify(data,null,2));
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: maxBytes } });

  const sanitizeName = (name: string) => name.replace(/[^a-zA-Z0-9._-]/g,'_').replace(/\.+/g,'.');
  const makeKey = (fileName: string) => `${new Date().toISOString().slice(0,10)}/${randomUUID()}-${sanitizeName(fileName)}`;
  const publicUrl = (key: string) => `/api/media/files/${encodeURIComponent(key)}`;

  app.use('/api/media/files', (req, res, next) => {
    const key = decodeURIComponent(req.path.slice(1));
    const full = path.resolve(mediaDir, key);
    if (!full.startsWith(mediaDir)) return res.status(400).json({ error: 'asset_not_found' });
    if (!fs.existsSync(full)) return res.status(404).json({ error: 'asset_not_found' });
    res.sendFile(full);
    next();
  });

  app.post('/api/media/upload', upload.single('file'), (req, res) => {
    console.info('[API] media upload requested');
    const file = req.file;
    if (!file || !file.buffer?.length) return res.status(400).json({ error: 'empty_file' });
    if (!allowedMimes.has(file.mimetype)) return res.status(400).json({ error: 'unsupported_file_type' });
    if (!String(req.body.organization_id ?? '').trim()) return res.status(400).json({ error: 'validation_error', message: 'organization_id is required' });
    const key = makeKey(file.originalname);
    const target = path.resolve(mediaDir, key);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, file.buffer);
    const now = new Date().toISOString();
    const asset: MediaAsset = {
      id: randomUUID(), organization_id: String(req.body.organization_id || ''),
      brand_id: req.body.brand_id ? String(req.body.brand_id) : null, uploaded_by_user_id: null,
      source_type: (req.body.source_type || 'upload') as MediaAssetSourceType,
      asset_type: (req.body.asset_type || 'image') as MediaAssetType,
      file_name: sanitizeName(file.originalname), original_file_name: file.originalname, mime_type: file.mimetype,
      size_bytes: file.size, width: null, height: null, storage_provider: 'local', storage_key: key,
      public_url: publicUrl(key), thumbnail_url: publicUrl(key), preview_url: publicUrl(key),
      alt_text: null, tags: [], usage_count: 0, status: 'active', created_at: now, updated_at: now, metadata: {}
    };
    const db = read(); db.items.unshift(asset); write(db);
    console.info('[API] media asset created', { assetId: asset.id, storageKey: key });
    return res.status(200).json({ asset });
  });

  app.get('/api/media', (req, res) => {
    let items = read().items;
    const q = req.query as Record<string,string>;
    const status = q.status || 'active';
    items = items.filter((i) => i.status === status);
    if (q.organization_id) items = items.filter((i)=>i.organization_id===q.organization_id);
    if (q.brand_id) items = items.filter((i)=>i.brand_id===q.brand_id);
    if (q.asset_type) items = items.filter((i)=>i.asset_type===q.asset_type);
    if (q.source_type) items = items.filter((i)=>i.source_type===q.source_type);
    if (q.search) items = items.filter((i)=>i.file_name.toLowerCase().includes(q.search.toLowerCase()));
    if (q.tag) items = items.filter((i)=>i.tags?.includes(q.tag));
    res.json({ items, total: items.length });
  });

  app.get('/api/media/:id', (req,res)=>{
    const asset = read().items.find((i)=>i.id===req.params.id); if(!asset) return res.status(404).json({error:'asset_not_found'}); res.json({asset});
  });
  app.post('/api/media/:id/archive', (req,res)=>{
    const db = read(); const i = db.items.findIndex((x)=>x.id===req.params.id); if(i<0) return res.status(404).json({error:'asset_not_found'});
    db.items[i] = {...db.items[i], status:'archived', updated_at:new Date().toISOString()}; write(db); res.json({asset: db.items[i]});
  });
}
