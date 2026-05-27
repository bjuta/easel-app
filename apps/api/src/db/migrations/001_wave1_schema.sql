create extension if not exists pgcrypto;
create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now());

create table if not exists organizations (
  id uuid primary key default gen_random_uuid(), name text not null, slug text, status text default 'active', metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists brands (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations(id) on delete cascade, name text not null, slug text, description text, status text default 'active', metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists idx_brands_org on brands(organization_id);
create table if not exists brand_sources (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations(id) on delete cascade, brand_id uuid references brands(id) on delete set null, type text, name text, url text, status text, config jsonb not null default '{}'::jsonb, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists idx_brand_sources_org on brand_sources(organization_id);
create table if not exists asset_folders (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations(id) on delete cascade, parent_id uuid references asset_folders(id) on delete set null, name text not null, slug text, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists idx_asset_folders_org on asset_folders(organization_id);
create table if not exists assets (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references organizations(id) on delete cascade, brand_id uuid references brands(id) on delete set null, folder_id uuid references asset_folders(id) on delete set null, name text, type text, mime_type text, url text, storage_key text, width int, height int, size_bytes bigint, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists idx_assets_org on assets(organization_id);
create table if not exists design_schools (
  id uuid primary key default gen_random_uuid(), key text unique, name text not null, description text, principles jsonb not null default '[]'::jsonb, visual_language jsonb not null default '{}'::jsonb, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists template_families (
  id uuid primary key default gen_random_uuid(), organization_id uuid references organizations(id) on delete set null, design_school_id uuid references design_schools(id) on delete set null, key text, name text, description text, status text, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists idx_template_families_org on template_families(organization_id);
create table if not exists templates (
  id uuid primary key default gen_random_uuid(), organization_id uuid references organizations(id) on delete set null, family_id uuid references template_families(id) on delete set null, design_school_id uuid references design_schools(id) on delete set null, key text, name text, format text, canvas_width int, canvas_height int, template_data jsonb not null default '{}'::jsonb, tags text[] not null default '{}', status text, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists idx_templates_org on templates(organization_id);
create table if not exists specimens (
  id uuid primary key default gen_random_uuid(), organization_id uuid references organizations(id) on delete set null, design_school_id uuid references design_schools(id) on delete set null, template_id uuid references templates(id) on delete set null, title text, description text, status text, specimen_data jsonb not null default '{}'::jsonb, atoms jsonb not null default '{}'::jsonb, review_state text, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists idx_specimens_org on specimens(organization_id);
