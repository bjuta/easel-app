import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { appEnv } from '../config/env.js';
import { getDbClient, healthCheck } from '../db/client.js';
import { MemoryRepository } from './base-repository.js';
import type { Repo } from './base-repository.js';
import { memoryStore } from './memory-store.js';

type Filters = { organizationId?: string; search?: string; limit?: number; offset?: number };

const snakeToCamel = (row: Record<string, unknown>) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v]));
const jsonLikeKeys = new Set([
  'metadata',
  'validation_report',
  'mapping_report',
  'activation_report',
  'payload_json',
  'provenance_json',
  'validation_warnings',
  'canvas_blueprint_json',
  'rules_json',
  'quality_gates_json',
  'source_knowledge_used',
  'risks',
  'unresolved_questions',
  'input_json',
  'result_json',
  'canvas_document_json',
  'editable_document_json',
  'qa_snapshot_json',
]);

const toPostgresValue = (key: string, value: unknown): unknown => {
  if (value === undefined) return null;

  if (jsonLikeKeys.has(key)) {
    if (typeof value === 'string') return value;
    return JSON.stringify(value ?? (key === 'validation_warnings' ? [] : {}));
  }

  return value;
};

const camelToSnake = (row: Record<string, unknown>) => Object.fromEntries(
  Object.entries(row).map(([k, v]) => {
    const snakeKey = k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
    return [snakeKey, toPostgresValue(snakeKey, v)];
  })
);

class PostgresRepository<T extends { id: string; createdAt: string; updatedAt: string; organizationId?: string }> implements Repo<T> {
  constructor(private readonly pool: Pool, private readonly table: string) {}
  async list(filters?: Filters) {
    const where: string[] = []; const args: unknown[] = [];
    if (filters?.organizationId) { args.push(filters.organizationId); where.push(`organization_id = $${args.length}`); }
    if (filters?.search) { args.push(`%${filters.search}%`); where.push(`cast(row_to_json(${this.table}) as text) ilike $${args.length}`); }
    const w = where.length ? `where ${where.join(' and ')}` : '';
    const total = await this.pool.query(`select count(*)::int as count from ${this.table} ${w}`, args);
    if (typeof filters?.limit === 'number') args.push(filters.limit);
    if (typeof filters?.offset === 'number') args.push(filters.offset);
    const limit = typeof filters?.limit === 'number' ? `limit $${args.length - (typeof filters?.offset === 'number' ? 1 : 0)}` : '';
    const offset = typeof filters?.offset === 'number' ? `offset $${args.length}` : '';
    const rows = await this.pool.query(`select * from ${this.table} ${w} order by created_at desc ${limit} ${offset}`, args);
    return { data: rows.rows.map((r) => snakeToCamel(r) as T), count: total.rows[0].count as number };
  }
  async get(id: string) { const r = await this.pool.query(`select * from ${this.table} where id = $1`, [id]); return r.rowCount ? (snakeToCamel(r.rows[0]) as T) : null; }
  async create(input: Omit<T, 'id'|'createdAt'|'updatedAt'> & Partial<Pick<T, 'id'>>) {
    const payload = camelToSnake({ ...input, id: input.id ?? randomUUID() });
    const keys = Object.keys(payload); const vals = Object.values(payload);
    const q = `insert into ${this.table} (${keys.join(',')}) values (${keys.map((_,i)=>`$${i+1}`).join(',')}) returning *`;
    const r = await this.pool.query(q, vals);
    return snakeToCamel(r.rows[0]) as T;
  }
  async update(id:string, patch: Partial<Omit<T,'id'|'createdAt'>>) {
    const payload = camelToSnake(patch as Record<string, unknown>); const keys = Object.keys(payload); if (!keys.length) return this.get(id);
    const vals = Object.values(payload); const sets = keys.map((k,i)=>`${k}=$${i+1}`);
    vals.push(id);
    const r = await this.pool.query(`update ${this.table} set ${sets.join(',')}, updated_at=now() where id=$${vals.length} returning *`, vals);
    return r.rowCount ? (snakeToCamel(r.rows[0]) as T) : null;
  }
  async delete(id:string){ const r = await this.pool.query(`delete from ${this.table} where id=$1`, [id]); return (r.rowCount ?? 0) > 0; }
  async deleteWhere(predicate: (record: T) => boolean) {
    if (this.table !== 'assets') return 0;
    const rows = await this.pool.query(`select * from ${this.table} where status = 'pending_upload'`);
    const staleIds = rows.rows
      .map((row) => snakeToCamel(row) as T)
      .filter((row) => predicate(row))
      .map((row) => row.id);
    if (!staleIds.length) return 0;
    const deleted = await this.pool.query(`delete from ${this.table} where id = any($1::uuid[])`, [staleIds]);
    return deleted.rowCount ?? 0;
  }
}

export async function ensureRepositoryDriver(): Promise<'postgres'|'memory'> {
  if (appEnv.REPOSITORY_DRIVER === 'postgres') {
    const db = await healthCheck();
    if (db !== 'reachable') throw new Error(`Postgres required but unavailable: ${db}`);
    return 'postgres';
  }
  return 'memory';
}

export async function createRepository<T extends { id: string; createdAt: string; updatedAt: string; organizationId?: string }>(table:string, memoryMap: Map<string, Record<string, unknown>>): Promise<Repo<T>> {
  const driver = await ensureRepositoryDriver();
  if (driver === 'postgres') return new PostgresRepository<T>(getDbClient()!, table);
  return new MemoryRepository<T>(memoryMap as Map<string, T>);
}

export { memoryStore };
export type { Repo };
