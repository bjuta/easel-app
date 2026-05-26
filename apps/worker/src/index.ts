import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { generateSpecimenSeeds, shouldPersistSpecimen, generatePreviewUrl } from '@easel/design-engine';

const intervalMs = Number(process.env.WORKER_TICK_MS ?? 2000);
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(currentDir, '../../../');
const dbPath = process.env.DEV_JOB_STORE_PATH ?? path.join(repoRoot, '.runtime-specimens.json');
const init = { specimens: [], batches: [], jobs: [], templates: [] as any[] };
const read = () => (fs.existsSync(dbPath) ? JSON.parse(fs.readFileSync(dbPath, 'utf8')) : init);
const write = (d: any) => fs.writeFileSync(dbPath, JSON.stringify(d, null, 2));

console.log(`Worker started: specimen.batch.run, specimen.preview.generate, template.reseed, jobStore=${dbPath}`);
setInterval(() => {
  const db = read();
  const job = db.jobs.find((j: any) => j.status === 'queued');
  if (!job) return;

  job.status = 'running';
  job.progress = Math.max(1, Number(job.progress ?? 0));
  job.message = 'Running';
  job.updatedAt = new Date().toISOString();

  if (job.type === 'specimen.batch.run') {
    console.info('[Worker] job received', { jobId: job.id, batchId: job.batchId });
    const batch = db.batches.find((b: any) => b.id === job.batchId);
    const seeds = generateSpecimenSeeds(batch?.batch ?? 'A', batch?.school);
    const chunk = 20;
    let queued = 0;
    let rejected = 0;
    const weak: string[] = [];

    for (let i = 0; i < seeds.length; i += chunk) {
      const part = seeds.slice(i, i + chunk);
      queued += part.length;
      for (const s of part) {
        if (!shouldPersistSpecimen(s.preflight_scores.overall)) {
          rejected += 1;
          weak.push(s.title);
          continue;
        }
        db.specimens.push({ id: randomUUID(), ...s, preview_url: generatePreviewUrl(randomUUID()), created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
      }
      job.progress = Math.round(((i + part.length) / seeds.length) * 100);
      job.updatedAt = new Date().toISOString();
      console.info('[Worker] job progress', { jobId: job.id, progress: job.progress });
    }

    job.status = 'completed';
    job.progress = 100;
    job.message = 'Completed';
    job.result = { queued, rejected, weak: weak.slice(0, 10) };
    job.updatedAt = new Date().toISOString();
    console.info('[Worker] job completed', { jobId: job.id, result: job.result });
    if (batch) batch.status = 'completed';
  }

  if (job.type === 'template.reseed') {
    db.templates = db.specimens.filter((s: any) => s.status === 'approved').map((s: any) => ({ id: randomUUID(), specimen_id: s.id, title: s.title }));
    job.progress = 100; job.status = 'completed';
    job.message = 'Completed';
    job.updatedAt = new Date().toISOString();
  }

  if (job.type === 'specimen.preview.generate') {
    job.progress = 100;
    job.status = 'completed';
    job.message = 'Completed';
    job.updatedAt = new Date().toISOString();
  }

  write(db);
}, intervalMs);
