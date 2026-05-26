import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { generateSpecimenSeeds, shouldPersistSpecimen, generatePreviewUrl } from '@easel/design-engine';

const intervalMs = Number(process.env.WORKER_TICK_MS ?? 2000);
const dbPath = path.join(process.cwd(), '.runtime-specimens.json');
const init = { specimens: [], batches: [], jobs: [], templates: [] as any[] };
const read = () => (fs.existsSync(dbPath) ? JSON.parse(fs.readFileSync(dbPath, 'utf8')) : init);
const write = (d: any) => fs.writeFileSync(dbPath, JSON.stringify(d, null, 2));

console.log('Worker started: specimen.batch.run, specimen.preview.generate, template.reseed');
setInterval(() => {
  const db = read();
  const job = db.jobs.find((j: any) => j.status === 'queued');
  if (!job) return;
  job.status = 'running';

  if (job.type === 'specimen.batch.run') {
    const batch = db.batches.find((b: any) => b.id === job.batchId);
    const seeds = generateSpecimenSeeds(batch?.batch ?? 'A', batch?.school);
    const chunk = 20;
    for (let i = 0; i < seeds.length; i += chunk) {
      const part = seeds.slice(i, i + chunk);
      for (const s of part) {
        if (!shouldPersistSpecimen(s.preflight_scores.overall)) continue;
        db.specimens.push({ id: randomUUID(), ...s, preview_url: generatePreviewUrl(randomUUID()), created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
      }
      job.progress = Math.round(((i + part.length) / seeds.length) * 100);
    }
    job.status = 'completed';
    if (batch) batch.status = 'completed';
  }

  if (job.type === 'template.reseed') {
    db.templates = db.specimens.filter((s: any) => s.status === 'approved').map((s: any) => ({ id: randomUUID(), specimen_id: s.id, title: s.title }));
    job.progress = 100; job.status = 'completed';
  }

  if (job.type === 'specimen.preview.generate') { job.progress = 100; job.status = 'completed'; }

  write(db);
}, intervalMs);
