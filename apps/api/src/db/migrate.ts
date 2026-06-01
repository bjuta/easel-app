import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDbClient } from './client.js';

const pool = getDbClient();
if (!pool) throw new Error('DATABASE_URL required');
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');
const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
await pool.query('create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now())');
const applied = new Set((await pool.query('select version from schema_migrations')).rows.map((r) => r.version as string));
for (const file of files) {
  if (applied.has(file)) continue;
  console.log(`applying ${file}`);
  const sql = await readFile(path.join(dir, file), 'utf8');
  await pool.query('begin');
  try {
    await pool.query(sql);
    await pool.query('insert into schema_migrations(version) values($1) on conflict do nothing', [file]);
    await pool.query('commit');
    console.log(`applied ${file}`);
  } catch (e) {
    await pool.query('rollback');
    console.error(`failed ${file}`);
    throw e;
  }
}
console.log('migrations current');
await pool.end();