import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { designAtoms, designSchools } from '@easel/design-corpus';

const app = express(); app.use(express.json());
const port = Number(process.env.PORT ?? 4000);
const dbPath = path.join(process.cwd(), '.runtime-specimens.json');
const init = { specimens: [], batches: [], jobs: [], templates: [] as any[] };
const read = () => (fs.existsSync(dbPath) ? JSON.parse(fs.readFileSync(dbPath, 'utf8')) : init);
const write = (d: any) => fs.writeFileSync(dbPath, JSON.stringify(d, null, 2));
const noCache = (res: express.Response) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
};

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/design-schools', (_q, r) => r.json({ items: designSchools }));
app.get('/api/design-atoms', (_q, r) => r.json({ items: designAtoms }));

app.post('/api/specimen-batches', (req, res) => {
  const db = read(); const batch = { id: randomUUID(), ...req.body, status: 'queued', created_at: new Date().toISOString() };
  console.info('[API] specimen batch created', { batchId: batch.id });
  const job = { id: randomUUID(), type: 'specimen.batch.run', batchId: batch.id, status: 'queued', progress: 0, created_at: new Date().toISOString() };
  console.info('[API] job created', { jobId: job.id, type: job.type });
  db.batches.push(batch); db.jobs.push(job); write(db); res.json({ batch, job });
});
app.post('/api/specimen-batches/:id/run', (req, res) => {
  console.info('[API] specimen batch run requested', { batchId: req.params.id });
  const db = read(); const job = { id: randomUUID(), type: 'specimen.batch.run', batchId: req.params.id, status: 'queued', progress: 0, created_at: new Date().toISOString() };
  console.info('[API] job created', { jobId: job.id, type: job.type });
  db.jobs.push(job); write(db); res.json({ job });
});
app.get('/api/specimen-batches/:id', (req, res) => {
  noCache(res);
  const db = read();
  res.json(db.batches.find((b: any) => b.id === req.params.id) ?? null);
});
app.get('/api/specimen-batches/:id/jobs', (req, res) => {
  noCache(res);
  const db = read();
  const items = db.jobs.filter((j: any) => j.batchId === req.params.id);
  const latest = items[items.length - 1];
  console.info('[API] job status requested', {
    batchId: req.params.id,
    jobId: latest?.id,
    status: latest?.status,
    progress: latest?.progress,
  });
  res.json({ items });
});
app.get('/api/jobs/:id', (req, res) => {
  noCache(res);
  const db = read();
  const job = db.jobs.find((j: any) => j.id === req.params.id) ?? null;
  console.info('[API] job status requested', { jobId: req.params.id, status: job?.status, progress: job?.progress });
  res.json(job);
});
app.get('/api/specimens', (_req, res) => {
  noCache(res);
  const db = read();
  res.json({ items: db.specimens });
});
app.post('/api/specimens', (req, res) => { const db = read(); const item = { id: randomUUID(), ...req.body, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }; db.specimens.push(item); write(db); res.json(item); });
app.patch('/api/specimens/:id', (req, res) => { const db = read(); const i = db.specimens.findIndex((s: any) => s.id === req.params.id); if (i < 0) return res.status(404).end(); db.specimens[i] = { ...db.specimens[i], ...req.body, updated_at: new Date().toISOString() }; write(db); res.json(db.specimens[i]); });
app.post('/api/specimens/:id/approve', (req, res) => { const db = read(); const s = db.specimens.find((x: any) => x.id === req.params.id); if (!s) return res.status(404).end(); s.status='approved'; db.templates.push({ id: randomUUID(), specimen_id: s.id, title: s.title }); write(db); res.json(s); });
app.post('/api/specimens/:id/reject', (req, res) => { const db = read(); const s = db.specimens.find((x: any) => x.id === req.params.id); if (!s) return res.status(404).end(); s.status='rejected'; s.rejection_reason=req.body?.reason; write(db); res.json(s); });
app.get('/api/templates', (_req, res) => { const db = read(); res.json({ items: db.templates }); });
app.post('/api/templates/reseed', (_req, res) => { const db = read(); db.jobs.push({ id: randomUUID(), type: 'template.reseed', status: 'queued', progress: 0, created_at: new Date().toISOString() }); write(db); res.json({ queued: true }); });

app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
