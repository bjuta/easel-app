create extension if not exists pgcrypto;

-- ═══════════════════════════════════════════════════════════════
-- 011_art_direction_promotion.sql
-- Adds studio_promoted_template_families table for v0.6.
-- Promotes approved template family drafts into canonical
-- template families that can be activated for the template system.
-- ═══════════════════════════════════════════════════════════════

create table if not exists studio_promoted_template_families (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  brand_id uuid not null,
  brand_design_system_id uuid not null,
  template_family_draft_id uuid not null unique,
  family_key text not null,
  display_name text not null,
  surface text not null,
  intent text not null,
  format_targets jsonb not null default '[]'::jsonb,
  status text not null default 'promoted' check (status in ('promoted', 'active', 'inactive', 'archived')),
  ai_generated boolean not null default true,
  canvas_blueprint_json jsonb not null default '{}'::jsonb,
  rules_json jsonb not null default '{}'::jsonb,
  provenance_json jsonb not null default '{}'::jsonb,
  source_research_pack_ids jsonb not null default '[]'::jsonb,
  source_knowledge_ids jsonb not null default '[]'::jsonb,
  payload_checksum text,
  promoted_by_user_id uuid,
  promoted_at timestamptz not null default now(),
  activated_by_user_id uuid,
  activated_at timestamptz,
  deactivated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_studio_promoted_template_families_org on studio_promoted_template_families(organization_id);
create index if not exists idx_studio_promoted_template_families_brand on studio_promoted_template_families(brand_id);
create index if not exists idx_studio_promoted_template_families_system on studio_promoted_template_families(brand_design_system_id);
create index if not exists idx_studio_promoted_template_families_status on studio_promoted_template_families(status);
create index if not exists idx_studio_promoted_template_families_surface on studio_promoted_template_families(surface);
create index if not exists idx_studio_promoted_template_families_draft on studio_promoted_template_families(template_family_draft_id);

-- Unique constraint: one canonical family per org + brand + key
create unique index if not exists idx_studio_promoted_template_families_unique_key on studio_promoted_template_families(organization_id, brand_id, family_key);

-- Mark migration as applied
insert into schema_migrations (version, applied_at) values ('011_art_direction_promotion.sql', now()) on conflict do nothing;