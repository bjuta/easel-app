import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { appEnv } from '../config/env.js';
import { getDbClient, healthCheck } from '../db/client.js';
import { MemoryRepository } from './base-repository.js';
import { memoryStore } from './memory-store.js';

type Filters = { organizationId?: string; search?: string; limit?: number; offset?: number };
type Repo<T extends { id: string; createdAt: string; updatedAt: string; organizationId?: string }> = {
  list(filters?: Filters): Promise<{ data: T[]; count: number }>;
  get(id: string): Promise<T | null>;
  create(input: Omit<T, 'id' | 'createdAt' | 'updatedAt'> & Partial<Pick<T, 'id'>>): Promise<T>;
  update(id: string, patch: Partial<Omit<T, 'id' | 'createdAt'>>): Promise<T | null>;
  delete(id: string): Promise<boolean>;
};

const snakeToCamel = (row: Record<string, unknown>) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v]));
const camelToSnake = (row: Record<string, unknown>) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`), v]));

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
  return new MemoryRepository(memoryMap as Map<string, T>) as Repo<T>;
}

export { memoryStore };
export type { Repo };
