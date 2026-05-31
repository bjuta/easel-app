create extension if not exists pgcrypto;

-- ═══════════════════════════════════════════════════════════════
-- 010_art_direction_template_family_drafts.sql
-- Adds studio_template_family_drafts table for v0.5.
-- Template family drafts generated from approved brand design systems.
-- ═══════════════════════════════════════════════════════════════

create table if not exists studio_template_family_drafts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references studio_organizations(id) on delete cascade,
  brand_id uuid not null,
  brand_design_system_id uuid not null,
  status text not null default 'draft' check (status in ('draft', 'needs_review', 'approved', 'rejected', 'archived')),
  review_status text not null default 'draft' check (review_status in ('draft', 'needs_review', 'approved', 'rejected', 'archived')),
  key text not null,
  name text not null,
  surface text not null,
  intent text not null,
  format_targets jsonb not null default '[]'::jsonb,
  payload_json jsonb not null default '{}'::jsonb,
  canvas_blueprint_json jsonb not null default '{}'::jsonb,
  provenance_json jsonb not null default '{}'::jsonb,
  confidence numeric(3,2) check (confidence >= 0 and confidence <= 1),
  ai_job_id uuid,
  generated_at timestamptz,
  created_by_user_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_studio_template_family_drafts_org on studio_template_family_drafts(organization_id);
create index if not exists idx_studio_template_family_drafts_brand on studio_template_family_drafts(brand_id);
create index if not exists idx_studio_template_family_drafts_system on studio_template_family_drafts(brand_design_system_id);
create index if not exists idx_studio_template_family_drafts_status on studio_template_family_drafts(status);
create index if not exists idx_studio_template_family_drafts_surface on studio_template_family_drafts(surface);
create index if not exists idx_studio_template_family_drafts_key on studio_template_family_drafts(key);

-- Unique constraint: one draft per key per system
create unique index if not exists idx_studio_template_family_drafts_unique_key on studio_template_family_drafts(brand_design_system_id, key);

-- Mark migration as applied
insert into schema_migrations (version, applied_at) values ('010_art_direction_template_family_drafts.sql', now()) on conflict do nothing;