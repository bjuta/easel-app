import { randomUUID } from 'node:crypto';

export class MemoryRepository<T extends { id: string; createdAt: string; updatedAt: string; organizationId?: string }> {
  constructor(private readonly store: Map<string, T>) {}
  list(filters?: { organizationId?: string; search?: string; limit?: number; offset?: number }): { data: T[]; count: number } {
    let data = Array.from(this.store.values());
    if (filters?.organizationId) data = data.filter((d) => d.organizationId === filters.organizationId);
    if (filters?.search) data = data.filter((d) => JSON.stringify(d).toLowerCase().includes(filters.search!.toLowerCase()));
    const count = data.length;
    if (typeof filters?.offset === 'number') data = data.slice(filters.offset);
    if (typeof filters?.limit === 'number') data = data.slice(0, filters.limit);
    return { data, count };
  }
  get(id: string): T | null { return this.store.get(id) ?? null; }
  create(input: Omit<T, 'id' | 'createdAt' | 'updatedAt'> & Partial<Pick<T, 'id'>>): T {
    const now = new Date().toISOString();
    const record = { ...input, id: input.id ?? randomUUID(), createdAt: now, updatedAt: now } as T;
    this.store.set(record.id, record);
    return record;
  }
  update(id: string, patch: Partial<Omit<T, 'id' | 'createdAt'>>): T | null {
    const current = this.store.get(id); if (!current) return null;
    const next = { ...current, ...patch, id: current.id, createdAt: current.createdAt, updatedAt: new Date().toISOString() } as T;
    this.store.set(id, next); return next;
  }
  delete(id: string): boolean { return this.store.delete(id); }
}
