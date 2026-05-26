import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Organization } from '@easel/shared';

export type OrganizationStore = { items: Organization[] };

export function createOrganizationStore(repoRoot: string) {
  const dataDir = path.join(repoRoot, 'apps/api/.data');
  const dbPath = path.join(dataDir, 'organizations.json');
  fs.mkdirSync(dataDir, { recursive: true });

  const read = (): OrganizationStore => (fs.existsSync(dbPath) ? JSON.parse(fs.readFileSync(dbPath, 'utf8')) : { items: [] });
  const write = (data: OrganizationStore) => fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));

  const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');

  const list = () => read().items;
  const get = (id: string) => read().items.find((item) => item.id === id) ?? null;

  const create = (payload: { name: string; slug?: string }) => {
    const db = read();
    const now = new Date().toISOString();
    const baseSlug = slugify(payload.slug?.trim() || payload.name);
    const slug = baseSlug || `org-${randomUUID().slice(0, 8)}`;
    if (db.items.some((item) => item.slug.toLowerCase() === slug.toLowerCase())) {
      throw new Error('duplicate_slug');
    }
    const organization: Organization = { id: randomUUID(), name: payload.name.trim(), slug, status: 'active', created_at: now, updated_at: now, metadata: {} };
    db.items.unshift(organization);
    write(db);
    return organization;
  };

  const update = (id: string, patch: Partial<Organization>) => {
    const db = read();
    const idx = db.items.findIndex((item) => item.id === id);
    if (idx < 0) return null;
    db.items[idx] = { ...db.items[idx], ...patch, id, updated_at: new Date().toISOString() };
    write(db);
    return db.items[idx];
  };

  return { list, get, create, update };
}
