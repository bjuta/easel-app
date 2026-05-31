create extension if not exists pgcrypto;

-- ═══════════════════════════════════════════════════════════════
-- 009_brand_design_system_generation.sql
-- Adds generation metadata columns to studio_brand_design_systems
-- for AI-powered brand design system generation v0.4.
-- ═══════════════════════════════════════════════════════════════

-- Add new columns for generation tracking
alter table studio_brand_design_systems
  add column if not exists review_status text not null default 'draft' check (review_status in ('draft', 'needs_review', 'approved', 'rejected', 'archived', 'outdated')),
  add column if not exists payload_json jsonb not null default '{}'::jsonb,
  add column if not exists provenance_json jsonb not null default '{}'::jsonb,
  add column if not exists source_knowledge_used jsonb not null default '[]'::jsonb,
  add column if not exists risks jsonb not null default '[]'::jsonb,
  add column if not exists unresolved_questions jsonb not null default '[]'::jsonb,
  add column if not exists requires_human_approval boolean not null default true,
  add column if not exists ai_job_id uuid,
  add column if not exists generated_at timestamptz;

-- Add index for AI job tracking
create index if not exists idx_studio_brand_design_systems_job on studio_brand_design_systems(ai_job_id);

-- Expand status enum to include 'outdated'
-- Note: PostgreSQL enum handling is tricky, so we use a text check constraint.
-- The existing check constraint is: status in ('draft', 'needs_review', 'approved', 'rejected', 'archived')
-- We need to update it to include 'outdated'. First, drop the old constraint, then add the new one.

alter table studio_brand_design_systems drop constraint if exists studio_brand_design_systems_status_check;
alter table studio_brand_design_systems add constraint studio_brand_design_systems_status_check
  check (status in ('draft', 'needs_review', 'approved', 'rejected', 'archived', 'outdated'));

-- Mark migration as applied
insert into schema_migrations (version, applied_at) values ('009_brand_design_system_generation.sql', now()) on conflict do nothing;