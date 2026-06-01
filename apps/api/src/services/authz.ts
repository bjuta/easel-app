import { appEnv } from '../config/env.js';
import { getDbClient } from '../db/client.js';

type Membership = {
  organizationId: string;
  role: string;
  status: string;
};

const memoryMemberships = new Map<string, Membership[]>();

const isProductAdminRole = (role: string | null | undefined) => {
  if (!role) return false;
  const adminRoles = new Set([
    'product_owner',
    'product_admin',
    'support_admin',
    'owner',
    'admin',
    'org_admin',
  ]);
  return adminRoles.has(role);
};

export const isProductAdmin = (user: { globalRole: string | null }) => isProductAdminRole(user.globalRole);

export function resolveGlobalRole(email: string | null, tokenGlobalRole: string | null): string | null {
  if (email && appEnv.productOwnerEmails.includes(email.toLowerCase())) return 'product_owner';
  return tokenGlobalRole;
}


function throwIfMembershipTableMissing(error: unknown): never {
  if ((error as { code?: string }).code === '42P01') {
    throw new Error(
      'organization_memberships table is missing. Run database migrations before starting the authz service.',
    );
  }
  throw error;
}

export async function addOwnerMembership(userId: string, organizationId: string): Promise<void> {
  if (appEnv.REPOSITORY_DRIVER === 'postgres') {
    const pool = getDbClient();
    if (!pool) return;
    try {
      await pool.query(
      `insert into organization_memberships (user_id, organization_id, role, status)
       values ($1, $2, 'owner', 'active')
       on conflict (user_id, organization_id) do update set role = excluded.role, status = excluded.status, updated_at = now()`,
      [userId, organizationId],
      );
    } catch (error) {
      throwIfMembershipTableMissing(error);
    }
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
    try {
      const rows = await pool.query(
      `select organization_id as "organizationId", role, status
       from organization_memberships
       where user_id = $1 and status = 'active'
       order by created_at asc`,
      [userId],
      );
      return rows.rows as Membership[];
    } catch (error) {
      throwIfMembershipTableMissing(error);
    }
  }
  return memoryMemberships.get(userId) ?? [];
}

export async function hasOrganizationAccess(userId: string, organizationId: string): Promise<boolean> {
  const memberships = await getMemberships(userId);
  return memberships.some((m) => m.organizationId === organizationId && m.status === 'active');
}
