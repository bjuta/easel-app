import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { generateSpecimenSeeds, shouldPersistSpecimen, generatePreviewUrl } from '@easel/design-engine';
import { runMediaJob } from './mediaJobs';

const intervalMs = Number(process.env.WORKER_TICK_MS ?? 2000);
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(currentDir, '../../../');
const dbPath = process.env.DEV_JOB_STORE_PATH ?? path.join(repoRoot, '.runtime-specimens.json');
const init = { specimens: [], batches: [], jobs: [], templates: [] as any[] };
const read = () => (fs.existsSync(dbPath) ? JSON.parse(fs.readFileSync(dbPath, 'utf8')) : init);
const write = (d: any) => fs.writeFileSync(dbPath, JSON.stringify(d, null, 2));
const toDataSvg = (title: string, key: string) => {
  const safeTitle = (title || 'Specimen').slice(0, 48);
  const color = `#${Buffer.from(key).toString('hex').slice(0, 6).padEnd(6, '0')}`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='900'><rect width='100%' height='100%' fill='${color}'/><text x='60' y='110' font-family='Inter, Arial' font-size='44' fill='white'>${safeTitle}</text><text x='60' y='170' font-family='Inter, Arial' font-size='24' fill='white' opacity='0.85'>${key}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const planIdByBatch: Record<string, string> = {
  A: 'batch_a',
  B: 'batch_b',
  C: 'batch_c',
  D: 'batch_d',
};

const toStablePart = (value: unknown) => String(value ?? 'na').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'na';
const ACTIVE_STATUSES = new Set(['needs_review', 'approved', 'rejected']);

const buildSlotId = (planId: string, school: string, index: number) => `${toStablePart(planId)}:${toStablePart(school)}:${String(index + 1).padStart(3, '0')}`;

const buildGenerationIdentity = (batch: string, seed: any, index: number, organizationId: unknown) => {
  const plan_id = planIdByBatch[batch] ?? `batch_${toStablePart(batch)}`;
  const slot_id = buildSlotId(plan_id, seed.primary_discipline || 'unknown', index);
  const reference_school = seed.primary_discipline || 'unknown';
  const variant_index = index + 1;
  const identity = {
    plan_id,
    school: seed.primary_discipline || 'unknown',
    slot_id,
    reference_school,
    template_intent: seed.intended_use_case || seed.layout_family || 'unknown',
    format: seed.format || 'na',
    industry: seed.industry_context || 'na',
    role: seed.role || 'exemplar',
    variant_index,
  };
  const generated_key = [
    organizationId,
    identity.plan_id,
    identity.slot_id,
    identity.reference_school,
  ].map(toStablePart).join('|');
  return { ...identity, generated_key };
};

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
    let skippedDuplicates = 0;
    let rejected = 0;
    const weak: string[] = [];

    for (let i = 0; i < seeds.length; i += chunk) {
      const part = seeds.slice(i, i + chunk);
      for (let partIndex = 0; partIndex < part.length; partIndex += 1) {
        const s = part[partIndex];
        if (!shouldPersistSpecimen(s.preflight_scores.overall)) {
          rejected += 1;
          weak.push(s.title);
          continue;
        }
        const identity = buildGenerationIdentity(batch?.batch ?? 'A', s, i + partIndex, batch?.organization_id);
        console.info('[Worker] slot evaluated', { slotId: identity.slot_id, generatedKey: identity.generated_key });
        const existing = db.specimens.find((x: any) => x.organization_id === batch?.organization_id && x.plan_id === identity.plan_id && x.slot_id === identity.slot_id && ACTIVE_STATUSES.has(x.status));
        if (existing) {
          skippedDuplicates += 1;
          console.info('[Worker] duplicate skipped', { slotId: identity.slot_id });
          continue;
        }
        const conflicting = db.specimens.find((x: any) => x.organization_id === batch?.organization_id && x.plan_id === identity.plan_id && x.slot_id === identity.slot_id && ACTIVE_STATUSES.has(x.status));
        if (conflicting) {
          throw new Error(`Unique active specimen key violated for slot ${identity.slot_id}`);
        }
        queued += 1;
        const specimenId = randomUUID();
        const preview = generatePreviewUrl(specimenId) || toDataSvg(s.title, identity.generated_key);
        db.specimens.push({
          id: specimenId,
          ...s,
          organization_id: batch?.organization_id,
          batch_id: job.batchId,
          generation_run_id: job.id,
          plan_id: identity.plan_id,
          slot_id: identity.slot_id,
          reference_school: identity.reference_school,
          template_intent: identity.template_intent,
          variant_index: identity.variant_index,
          generated_key: identity.generated_key,
          preview_url: preview,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        console.info('[Worker] specimen inserted', { slotId: identity.slot_id });
      }
      job.progress = Math.round(((i + part.length) / seeds.length) * 100);
      job.updatedAt = new Date().toISOString();
      console.info('[Worker] job progress', { jobId: job.id, progress: job.progress });
    }

    job.status = 'completed';
    job.progress = 100;
    job.message = 'Completed';
    job.result = { queued, skipped_duplicates: skippedDuplicates, rejected, weak: weak.slice(0, 10), superseded: 0, replaced: 0 };
    job.updatedAt = new Date().toISOString();
    console.info('[Worker] batch completed', { queued, skipped_duplicates: skippedDuplicates, superseded: 0 });
    if (batch) batch.status = 'completed';
  }

  if (job.type === 'template.reseed') {
    db.templates = db.specimens.filter((s: any) => s.status === 'approved').map((s: any) => ({ id: randomUUID(), specimen_id: s.id, title: s.title }));
    job.progress = 100; job.status = 'completed';
    job.message = 'Completed';
    job.updatedAt = new Date().toISOString();
  }

  if (job.type.startsWith('media.')) {
    runMediaJob(job.type, String((job as any).assetId || 'unknown'));
    job.progress = 100;
    job.status = 'completed';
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
