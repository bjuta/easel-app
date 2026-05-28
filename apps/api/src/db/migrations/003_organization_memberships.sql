create table if not exists organization_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  user_email text,
  organization_id uuid not null references organizations(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'designer', 'editor', 'reviewer', 'viewer')),
  status text not null default 'active' check (status in ('active', 'invited', 'suspended')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists organization_memberships_user_org_unique
on organization_memberships(user_id, organization_id);

create index if not exists organization_memberships_user_id_idx
on organization_memberships(user_id);

create index if not exists organization_memberships_organization_id_idx
on organization_memberships(organization_id);

create index if not exists organization_memberships_status_idx
on organization_memberships(status);
