create extension if not exists pgcrypto;

-- ═══════════════════════════════════════════════════════════════
-- 007_art_direction.sql
-- Art Direction System tables for brand design systems, research packs,
-- and review queue items.
-- ═══════════════════════════════════════════════════════════════

-- ── Brand Design Systems ──
create table if not exists studio_brand_design_systems (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  brand_id uuid not null references brands(id) on delete cascade,
  name text not null,
  version text not null default '1.0',
  status text not null default 'draft' check (status in ('draft', 'needs_review', 'approved', 'rejected', 'archived')),
  confidence numeric(4,3) not null default 0.75,
  brand_summary jsonb not null default '{}'::jsonb,
  art_direction_dna jsonb not null default '{}'::jsonb,
  tokens jsonb not null default '{}'::jsonb,
  composition_rules jsonb not null default '{}'::jsonb,
  surface_rules jsonb not null default '{}'::jsonb,
  cta_system jsonb not null default '{}'::jsonb,
  quality_gates jsonb not null default '{}'::jsonb,
  template_briefs jsonb not null default '[]'::jsonb,
  template_briefs_status jsonb not null default '{}'::jsonb,
  review_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_brand_design_systems_org on studio_brand_design_systems(organization_id);
create index if not exists idx_studio_brand_design_systems_brand on studio_brand_design_systems(brand_id);
create index if not exists idx_studio_brand_design_systems_status on studio_brand_design_systems(status);

-- ── Research Packs ──
create table if not exists studio_research_packs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  version text not null default '1.0',
  status text not null default 'uploaded' check (status in ('uploaded', 'imported', 'mapped', 'reviewed', 'approved', 'activated', 'validation_failed')),
  imported_by uuid,
  imported_at timestamptz,
  review_status text not null default 'pending' check (review_status in ('pending', 'in_review', 'approved', 'rejected')),
  num_reference_schools int not null default 0,
  num_specimens int not null default 0,
  num_surfaces int not null default 0,
  validation_report jsonb not null default '{}'::jsonb,
  mapping_report jsonb not null default '{}'::jsonb,
  file_path text,
  -- Provenance
  uploaded_by uuid,
  uploaded_at timestamptz not null default now(),
  original_filename text,
  file_checksum text,
  file_size_bytes bigint,
  validation_engine_version text not null default '0.1.0',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_research_packs_org on studio_research_packs(organization_id);
create index if not exists idx_studio_research_packs_status on studio_research_packs(status);

-- ── Art Direction Reviews ──
create table if not exists studio_art_direction_reviews (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  research_pack_id uuid references studio_research_packs(id) on delete set null,
  item_type text not null check (item_type in ('token_change', 'composition_rule', 'surface_rule', 'cta_intent', 'quality_gate', 'template_brief', 'research_pack', 'constitution', 'taxonomy', 'reference_school', 'surface_system', 'specimen', 'schema', 'example')),
  item_id text not null,
  item_name text not null,
  source text,
  source_path text,
  confidence numeric(4,3),
  risk_level text check (risk_level in ('low', 'medium', 'high')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'needs_changes')),
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  review_notes text,
  payload_json jsonb not null default '{}'::jsonb,
  provenance_json jsonb not null default '{}'::jsonb,
  validation_warnings jsonb not null default '[]'::jsonb
);
create index if not exists idx_studio_art_direction_reviews_org on studio_art_direction_reviews(organization_id);
create index if not exists idx_studio_art_direction_reviews_status on studio_art_direction_reviews(status);
create index if not exists idx_studio_art_direction_reviews_item on studio_art_direction_reviews(item_type, item_id);
create index if not exists idx_studio_art_direction_reviews_pack on studio_art_direction_reviews(research_pack_id);

-- Mark migration as applied
insert into schema_migrations (version, applied_at) values ('007_art_direction.sql', now()) on conflict do nothing;