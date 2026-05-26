import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { designAtoms, designSchools } from '@easel/design-corpus';
import { registerMediaRoutes } from './media';
import { registerOrganizationRoutes } from './organizations/organization.routes';

const app = express();
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json());
const port = Number(process.env.PORT ?? 4000);

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(currentDir, '../../../');
const dbPath = process.env.DEV_JOB_STORE_PATH ?? path.join(repoRoot, '.runtime-specimens.json');

type JobStatus = 'queued' | 'running' | 'completed' | 'failed';
interface JobRecord {
  id: string;
  batchId: string;
  type: string;
  status: JobStatus;
  progress: number;
  message?: string;
  createdAt: string;
  updatedAt: string;
  result?: unknown;
  error?: string;
}

const init = { specimens: [], batches: [], jobs: [] as JobRecord[], templates: [] as any[] };
const read = () => (fs.existsSync(dbPath) ? JSON.parse(fs.readFileSync(dbPath, 'utf8')) : init);
const write = (d: any) => fs.writeFileSync(dbPath, JSON.stringify(d, null, 2));
const nowIso = () => new Date().toISOString();
const ACTIVE_STATUSES = new Set(['needs_review', 'approved', 'rejected']);
const noCache = (res: express.Response) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
};

const createJob = (batchId: string, type = 'specimen.batch.run'): JobRecord => ({
  id: randomUUID(),
  batchId,
  type,
  status: 'queued',
  progress: 0,
  message: 'Queued',
  createdAt: nowIso(),
  updatedAt: nowIso(),
});

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/design-schools', (_q, r) => r.json({ items: designSchools }));
app.get('/api/design-atoms', (_q, r) => r.json({ items: designAtoms }));
registerMediaRoutes(app, repoRoot);
registerOrganizationRoutes(app, repoRoot);

app.post('/api/specimen-batches', (req, res) => {
  const db = read();
  const batch = { id: randomUUID(), ...req.body, status: 'queued', created_at: nowIso() };
  const job = createJob(batch.id);
  console.info('[API] job created', { jobId: job.id, batchId: batch.id });
  db.batches.push(batch);
  db.jobs.push(job);
  write(db);
  res.json({ batch, job });
});

app.post('/api/specimen-batches/:id/run', (req, res) => {
  const batchId = req.params.id;
  console.info('[API] batch run requested', { batchId });
  const db = read();
  const job = createJob(batchId);
  db.jobs.push(job);
  write(db);
  console.info('[API] job created', { jobId: job.id, batchId: job.batchId });
  noCache(res);
  res.status(202).json({ jobId: job.id, batchId: job.batchId, status: job.status, progress: job.progress });
});

app.get('/api/specimen-batches/:id/jobs', (req, res) => {
  noCache(res);
  const db = read();
  const items = db.jobs.filter((j: JobRecord) => j.batchId === req.params.id);
  const latest = items[items.length - 1];
  if (latest) {
    console.info('[API] job polled', { jobId: latest.id, status: latest.status, progress: latest.progress });
  }
  res.status(200).json({ items, latest: latest ?? null });
});

app.get('/api/jobs/:id', (req, res) => {
  noCache(res);
  const db = read();
  const job = db.jobs.find((j: JobRecord) => j.id === req.params.id) ?? null;
  if (job) {
    console.info('[API] job polled', { jobId: job.id, status: job.status, progress: job.progress });
  }
  res.status(200).json(job);
});

app.get('/api/specimen-batches/:id', (req, res) => {
  noCache(res);
  const db = read();
  res.json(db.batches.find((b: any) => b.id === req.params.id) ?? null);
});

app.get('/api/specimens', (_req, res) => {
  noCache(res);
  const db = read();
  const status = String(_req.query.status ?? '').trim();
  const generationRunId = String(_req.query.generation_run_id ?? '').trim();
  const batchId = String(_req.query.batch_id ?? '').trim();
  const latestOnly = String(_req.query.latest_only ?? '').trim() === 'true';
  const includeSuperseded = String(_req.query.include_superseded ?? '').trim() === 'true';
  let items = db.specimens;
  if (!includeSuperseded) items = items.filter((s: any) => s.status !== 'superseded');
  if (status) items = items.filter((s: any) => s.status === status);
  if (generationRunId) items = items.filter((s: any) => s.generation_run_id === generationRunId);
  if (batchId) items = items.filter((s: any) => s.batch_id === batchId);
  const latestRunId = db.jobs.filter((j: JobRecord) => j.type === 'specimen.batch.run').slice(-1)[0]?.id;
  if (latestOnly && latestRunId) items = items.filter((s: any) => s.generation_run_id === latestRunId);
  const latestBatchCount = latestRunId ? items.filter((s: any) => s.generation_run_id === latestRunId).length : 0;
  const totalPending = db.specimens.filter((s: any) => s.status === 'needs_review').length;
  const pendingLatestBatch = latestRunId ? db.specimens.filter((s: any) => s.status === 'needs_review' && s.generation_run_id === latestRunId).length : 0;
  const approvedThisBatch = latestRunId ? db.specimens.filter((s: any) => s.status === 'approved' && s.generation_run_id === latestRunId).length : 0;
  const rejectedThisBatch = latestRunId ? db.specimens.filter((s: any) => s.status === 'rejected' && s.generation_run_id === latestRunId).length : 0;
  res.json({ items, total: items.length, latest_batch_count: latestBatchCount, total_pending: totalPending, pending_latest_batch: pendingLatestBatch, approved_this_batch: approvedThisBatch, rejected_this_batch: rejectedThisBatch, latest_generation_run_id: latestRunId ?? null });
});
app.post('/api/specimens/dedupe', (_req, res) => {
  const db = read();
  const groups = new Map<string, any[]>();
  for (const specimen of db.specimens) {
    const key = `${specimen.organization_id}|${specimen.plan_id}|${specimen.slot_id}`;
    if (!specimen.plan_id || !specimen.slot_id) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(specimen);
  }

  let duplicateGroups = 0;
  let rowsSuperseded = 0;
  let rowsKept = 0;

  for (const rows of groups.values()) {
    const activeRows = rows.filter((r) => ACTIVE_STATUSES.has(r.status));
    if (activeRows.length <= 1) continue;
    duplicateGroups += 1;
    const approved = activeRows.filter((r) => r.status === 'approved').sort((a, b) => String(b.updated_at || b.created_at).localeCompare(String(a.updated_at || a.created_at)));
    const pending = activeRows.filter((r) => r.status === 'needs_review').sort((a, b) => String(b.updated_at || b.created_at).localeCompare(String(a.updated_at || a.created_at)));
    const keep = approved[0] ?? pending[0] ?? activeRows.sort((a, b) => String(b.updated_at || b.created_at).localeCompare(String(a.updated_at || a.created_at)))[0];
    rowsKept += 1;
    for (const row of activeRows) {
      if (row.id === keep.id) continue;
      row.status = 'superseded';
      row.superseded_at = nowIso();
      row.updated_at = nowIso();
      rowsSuperseded += 1;
    }
  }

  write(db);
  console.info('[API] dedupe complete', { duplicateGroups, rowsSuperseded });
  res.json({ duplicate_groups: duplicateGroups, rows_superseded: rowsSuperseded, rows_kept: rowsKept });
});
app.post('/api/specimens', (req, res) => { const db = read(); const item = { id: randomUUID(), ...req.body, created_at: nowIso(), updated_at: nowIso() }; db.specimens.push(item); write(db); res.json(item); });
app.patch('/api/specimens/:id', (req, res) => { const db = read(); const i = db.specimens.findIndex((s: any) => s.id === req.params.id); if (i < 0) return res.status(404).end(); db.specimens[i] = { ...db.specimens[i], ...req.body, updated_at: nowIso() }; write(db); res.json(db.specimens[i]); });
app.post('/api/specimens/:id/approve', (req, res) => {
  const db = read();
  const s = db.specimens.find((x: any) => x.id === req.params.id);
  if (!s) return res.status(404).end();
  s.status = 'approved';
  s.updated_at = nowIso();
  const existingTemplate = db.templates.find((t: any) => t.specimen_id === s.id);
  if (!existingTemplate) {
    db.templates.push({ id: randomUUID(), specimen_id: s.id, title: s.title, preview_url: s.preview_url, source: 'approved_specimen', batch_id: s.batch_id, generation_run_id: s.generation_run_id, created_at: nowIso() });
  }
  write(db);
  res.json({ specimen: s, canonicalized_atoms: 0, template_created: !existingTemplate });
});
app.post('/api/specimens/:id/reject', (req, res) => { const db = read(); const s = db.specimens.find((x: any) => x.id === req.params.id); if (!s) return res.status(404).end(); s.status = 'rejected'; s.rejection_reason = req.body?.reason; write(db); res.json(s); });
app.get('/api/templates', (_req, res) => { const db = read(); res.json({ items: db.templates }); });
app.post('/api/templates/reseed', (_req, res) => { const db = read(); db.jobs.push({ id: randomUUID(), type: 'template.reseed', batchId: 'n/a', status: 'queued', progress: 0, createdAt: nowIso(), updatedAt: nowIso(), message: 'Queued' }); write(db); res.json({ queued: true }); });

app.listen(port, () => console.log(`API listening on http://localhost:${port}, jobStore=${dbPath}`));
