import { Pool } from 'pg';
import { appEnv } from '../config/env.js';
import { getDbClient } from '../db/client.js';

type Membership = {
  organizationId: string;
  role: string;
  status: string;
};

const memoryMemberships = new Map<string, Membership[]>();

const isProductAdminRole = (role: string | null | undefined) => role === 'product_owner' || role === 'product_admin';

export const isProductAdmin = (user: { globalRole: string | null }) => isProductAdminRole(user.globalRole);

export function resolveGlobalRole(email: string | null, tokenGlobalRole: string | null): string | null {
  if (email && appEnv.productOwnerEmails.includes(email.toLowerCase())) return 'product_owner';
  return tokenGlobalRole;
}

async function ensureMembershipTable(pool: Pool): Promise<void> {
  await pool.query(`create table if not exists organization_memberships (
    id uuid primary key default gen_random_uuid(),
    user_id text not null,
    organization_id uuid not null references organizations(id) on delete cascade,
    role text not null,
    status text not null default 'active',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique(user_id, organization_id)
  )`);
}

export async function addOwnerMembership(userId: string, organizationId: string): Promise<void> {
  if (appEnv.REPOSITORY_DRIVER === 'postgres') {
    const pool = getDbClient();
    if (!pool) return;
    await ensureMembershipTable(pool);
    await pool.query(
      `insert into organization_memberships (user_id, organization_id, role, status)
       values ($1, $2, 'owner', 'active')
       on conflict (user_id, organization_id) do update set role = excluded.role, status = excluded.status, updated_at = now()`,
      [userId, organizationId],
    );
    return;
  }
  const rows = memoryMemberships.get(userId) ?? [];
  const existing = rows.find((item) => item.organizationId === organizationId);
  if (existing) {
    existing.role = 'owner';
    existing.status = 'active';
  } else {
    rows.push({ organizationId, role: 'owner', status: 'active' });
  }
  memoryMemberships.set(userId, rows);
}

export async function getMemberships(userId: string): Promise<Membership[]> {
  if (appEnv.REPOSITORY_DRIVER === 'postgres') {
    const pool = getDbClient();
    if (!pool) return [];
    await ensureMembershipTable(pool);
    const rows = await pool.query(
      `select organization_id as "organizationId", role, status
       from organization_memberships
       where user_id = $1 and status = 'active'
       order by created_at asc`,
      [userId],
    );
    return rows.rows as Membership[];
  }
  return memoryMemberships.get(userId) ?? [];
}

export async function hasOrganizationAccess(userId: string, organizationId: string): Promise<boolean> {
  const memberships = await getMemberships(userId);
  return memberships.some((m) => m.organizationId === organizationId && m.status === 'active');
}
