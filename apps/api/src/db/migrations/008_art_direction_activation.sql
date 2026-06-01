create extension if not exists pgcrypto;

-- ═══════════════════════════════════════════════════════════════
-- 008_art_direction_activation.sql
-- Art Direction Activation tables for canonical engine knowledge.
-- Promotes approved mapped review items into active records.
-- ═══════════════════════════════════════════════════════════════

-- ── Activation Logs ──
create table if not exists art_direction_activation_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  research_pack_id uuid not null references studio_research_packs(id) on delete cascade,
  activated_by_user_id uuid,
  activated_at timestamptz not null default now(),
  deactivated_at timestamptz,
  deactivated_by_user_id uuid,
  action text not null check (action in ('activate', 'deactivate')),
  activation_report jsonb not null default '{}'::jsonb,
  rollback_token text,
  created_at timestamptz not null default now()
);
create index if not exists idx_ad_activation_logs_org on art_direction_activation_logs(organization_id);
create index if not exists idx_ad_activation_logs_pack on art_direction_activation_logs(research_pack_id);

-- ── Canonical Knowledge: Reference Schools ──
create table if not exists art_direction_reference_schools (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  research_pack_id uuid not null references studio_research_packs(id) on delete cascade,
  source_review_id uuid references studio_art_direction_reviews(id) on delete set null,
  key text not null,
  name text,
  version text not null default '1.0',
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  payload_json jsonb not null default '{}'::jsonb,
  provenance_json jsonb not null default '{}'::jsonb,
  payload_checksum text,
  activated_by_user_id uuid,
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_ad_ref_schools_org on art_direction_reference_schools(organization_id);
create unique index if not exists idx_ad_ref_schools_org_key_version on art_direction_reference_schools(organization_id, key, version);

-- ── Canonical Knowledge: Surface Systems ──
create table if not exists art_direction_surface_systems (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  research_pack_id uuid not null references studio_research_packs(id) on delete cascade,
  source_review_id uuid references studio_art_direction_reviews(id) on delete set null,
  key text not null,
  name text,
  version text not null default '1.0',
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  payload_json jsonb not null default '{}'::jsonb,
  provenance_json jsonb not null default '{}'::jsonb,
  payload_checksum text,
  activated_by_user_id uuid,
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_ad_surface_systems_org on art_direction_surface_systems(organization_id);
create unique index if not exists idx_ad_surface_systems_org_key_version on art_direction_surface_systems(organization_id, key, version);

-- ── Canonical Knowledge: Taxonomies ──
create table if not exists art_direction_taxonomies (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  research_pack_id uuid not null references studio_research_packs(id) on delete cascade,
  source_review_id uuid references studio_art_direction_reviews(id) on delete set null,
  key text not null,
  name text,
  version text not null default '1.0',
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  payload_json jsonb not null default '{}'::jsonb,
  provenance_json jsonb not null default '{}'::jsonb,
  payload_checksum text,
  activated_by_user_id uuid,
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_ad_taxonomies_org on art_direction_taxonomies(organization_id);
create unique index if not exists idx_ad_taxonomies_org_key_version on art_direction_taxonomies(organization_id, key, version);

-- ── Canonical Knowledge: Specimens ──
create table if not exists art_direction_specimens (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  research_pack_id uuid not null references studio_research_packs(id) on delete cascade,
  source_review_id uuid references studio_art_direction_reviews(id) on delete set null,
  key text not null,
  name text,
  version text not null default '1.0',
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  payload_json jsonb not null default '{}'::jsonb,
  provenance_json jsonb not null default '{}'::jsonb,
  payload_checksum text,
  activated_by_user_id uuid,
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_ad_specimens_org on art_direction_specimens(organization_id);
create unique index if not exists idx_ad_specimens_org_key_version on art_direction_specimens(organization_id, key, version);

-- ── Canonical Knowledge: Constitutions ──
create table if not exists art_direction_constitutions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  research_pack_id uuid not null references studio_research_packs(id) on delete cascade,
  source_review_id uuid references studio_art_direction_reviews(id) on delete set null,
  key text not null,
  name text,
  version text not null default '1.0',
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  payload_json jsonb not null default '{}'::jsonb,
  provenance_json jsonb not null default '{}'::jsonb,
  payload_checksum text,
  activated_by_user_id uuid,
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_ad_constitutions_org on art_direction_constitutions(organization_id);
create unique index if not exists idx_ad_constitutions_org_key_version on art_direction_constitutions(organization_id, key, version);

-- ── Canonical Knowledge: Schemas ──
create table if not exists art_direction_schemas (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  research_pack_id uuid not null references studio_research_packs(id) on delete cascade,
  source_review_id uuid references studio_art_direction_reviews(id) on delete set null,
  key text not null,
  name text,
  version text not null default '1.0',
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  payload_json jsonb not null default '{}'::jsonb,
  provenance_json jsonb not null default '{}'::jsonb,
  payload_checksum text,
  activated_by_user_id uuid,
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_ad_schemas_org on art_direction_schemas(organization_id);
create unique index if not exists idx_ad_schemas_org_key_version on art_direction_schemas(organization_id, key, version);

-- ── Canonical Knowledge: Examples ──
create table if not exists art_direction_examples (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  research_pack_id uuid not null references studio_research_packs(id) on delete cascade,
  source_review_id uuid references studio_art_direction_reviews(id) on delete set null,
  key text not null,
  name text,
  version text not null default '1.0',
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  payload_json jsonb not null default '{}'::jsonb,
  provenance_json jsonb not null default '{}'::jsonb,
  payload_checksum text,
  activated_by_user_id uuid,
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_ad_examples_org on art_direction_examples(organization_id);
create unique index if not exists idx_ad_examples_org_key_version on art_direction_examples(organization_id, key, version);

-- Mark migration as applied
insert into schema_migrations (version, applied_at) values ('008_art_direction_activation.sql', now()) on conflict do nothing;