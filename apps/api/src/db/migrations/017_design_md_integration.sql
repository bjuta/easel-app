create extension if not exists pgcrypto;

-- ═══════════════════════════════════════════════════════════════
-- 017_design_md_integration.sql
-- Adds design.md and lock/approval fields to studio_brand_design_systems
-- and campaign overlay fields to studio_campaigns.
-- ═══════════════════════════════════════════════════════════════

-- Brand Design Systems: design.md contract layer
alter table studio_brand_design_systems
add column if not exists design_md text,
add column if not exists lock_status text not null default 'draft' check (lock_status in ('draft', 'locked', 'needs_review')),
add column if not exists lock_approver_id text,
add column if not exists lock_approved_at timestamptz,
add column if not exists parent_hash text,
add column if not exists system_hash text,
add column if not exists design_md_version text not null default '1.0';

-- Campaigns: campaign overlay design.md and resolved system
alter table studio_campaigns
add column if not exists design_md text,
add column if not exists resolved_design_system jsonb default '{}'::jsonb;

-- Mark migration
insert into schema_migrations (version, applied_at)
values ('017_design_md_integration.sql', now())
on conflict do nothing;