import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDbClient } from './client.js';

export async function getMigrationStatus(): Promise<'current' | 'pending' | 'unavailable'> {
  const pool = getDbClient();
  if (!pool) return 'unavailable';
  try {
    const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');
    const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
    await pool.query('create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now())');
    const applied = new Set((await pool.query('select version from schema_migrations')).rows.map((r) => r.version as string));
    return files.every((f) => applied.has(f)) ? 'current' : 'pending';
  } catch {
    return 'unavailable';
  }
}
