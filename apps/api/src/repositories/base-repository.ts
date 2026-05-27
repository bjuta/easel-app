import { randomUUID } from 'node:crypto';

type Filters = { organizationId?: string; search?: string; limit?: number; offset?: number };

export type Repo<T extends { id: string; createdAt: string; updatedAt: string; organizationId?: string }> = {
  list(filters?: Filters): Promise<{ data: T[]; count: number }>;
  get(id: string): Promise<T | null>;
  create(input: Omit<T, 'id' | 'createdAt' | 'updatedAt'> & Partial<Pick<T, 'id'>>): Promise<T>;
  update(id: string, patch: Partial<Omit<T, 'id' | 'createdAt'>>): Promise<T | null>;
  delete(id: string): Promise<boolean>;
  deleteWhere(predicate: (record: T) => boolean): Promise<number>;
};

export class MemoryRepository<T extends { id: string; createdAt: string; updatedAt: string; organizationId?: string }> implements Repo<T> {
  constructor(private readonly store: Map<string, T>) {}
  async list(filters?: Filters): Promise<{ data: T[]; count: number }> {
    let data = Array.from(this.store.values());
    if (filters?.organizationId) data = data.filter((d) => d.organizationId === filters.organizationId);
    if (filters?.search) data = data.filter((d) => JSON.stringify(d).toLowerCase().includes(filters.search!.toLowerCase()));
    const count = data.length;
    if (typeof filters?.offset === 'number') data = data.slice(filters.offset);
    if (typeof filters?.limit === 'number') data = data.slice(0, filters.limit);
    return { data, count };
  }
  async get(id: string): Promise<T | null> { return this.store.get(id) ?? null; }
  async create(input: Omit<T, 'id' | 'createdAt' | 'updatedAt'> & Partial<Pick<T, 'id'>>): Promise<T> {
    const now = new Date().toISOString();
    const record = { ...input, id: input.id ?? randomUUID(), createdAt: now, updatedAt: now } as T;
    this.store.set(record.id, record);
    return record;
  }
  async update(id: string, patch: Partial<Omit<T, 'id' | 'createdAt'>>): Promise<T | null> {
    const current = this.store.get(id); if (!current) return null;
    const next = { ...current, ...patch, id: current.id, createdAt: current.createdAt, updatedAt: new Date().toISOString() } as T;
    this.store.set(id, next); return next;
  }
  async delete(id: string): Promise<boolean> { return this.store.delete(id); }
  async deleteWhere(predicate: (record: T) => boolean): Promise<number> {
    let deleted = 0;
    for (const [id, record] of this.store.entries()) {
      if (!predicate(record)) continue;
      this.store.delete(id);
      deleted += 1;
    }
    return deleted;
  }
}
