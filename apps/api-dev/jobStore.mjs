import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const DB_PATH = resolve(process.cwd(), 'apps/api-dev/.job-store.json');

function ensure() {
  mkdirSync(dirname(DB_PATH), { recursive: true });
  if (!existsSync(DB_PATH)) {
    writeFileSync(DB_PATH, JSON.stringify({ jobs: [] }, null, 2));
  }
}

function readDb() {
  ensure();
  return JSON.parse(readFileSync(DB_PATH, 'utf8'));
}

function writeDb(db) {
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

export function createJob({ batchId, type = 'specimen-batch' }) {
  const db = readDb();
  const now = new Date().toISOString();
  const job = {
    id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    batchId,
    type,
    status: 'queued',
    progress: 0,
    message: 'Queued',
    createdAt: now,
    updatedAt: now,
    result: null,
    error: null,
  };
  db.jobs.unshift(job);
  writeDb(db);
  return job;
}

export function updateJob(jobId, patch) {
  const db = readDb();
  const idx = db.jobs.findIndex((j) => j.id === jobId);
  if (idx < 0) return null;
  const next = { ...db.jobs[idx], ...patch, updatedAt: new Date().toISOString() };
  db.jobs[idx] = next;
  writeDb(db);
  return next;
}

export function getLatestBatchJob(batchId) {
  const db = readDb();
  return db.jobs.find((j) => j.batchId === batchId) ?? null;
}

export function getJob(jobId) {
  const db = readDb();
  return db.jobs.find((j) => j.id === jobId) ?? null;
}
