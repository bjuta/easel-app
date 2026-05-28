-- 004_studio_tables.sql
-- Comprehensive studio persistence layer for Easel API.
-- Adds all tables needed for the current studio experience to work end-to-end.

create extension if not exists pgcrypto;

-- ═══════════════════════════════════════════════════════════════
-- 1. Organizations extensions
-- ═══════════════════════════════════════════════════════════════

alter table organizations add column if not exists plan text default 'starter';
alter table organizations add column if not exists created_by text;
alter table organizations add column if not exists industry text;
alter table organizations add column if not exists art_direction_vibe text;
alter table organizations add column if not exists website_url text;
alter table organizations add column if not exists team_size text;
alter table organizations add column if not exists creative_tone text;
alter table organizations add column if not exists logo_url text;
alter table organizations add column if not exists description text;

-- ═══════════════════════════════════════════════════════════════
-- 2. Organization members and invites
-- ═══════════════════════════════════════════════════════════════

create table if not exists studio_organization_invites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  email text not null,
  role text not null default 'editor' check (role in ('owner', 'admin', 'designer', 'editor', 'reviewer', 'viewer')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'expired', 'revoked')),
  invited_by text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_org_invites_org on studio_organization_invites(organization_id);
create index if not exists idx_studio_org_invites_email on studio_organization_invites(email);

create table if not exists studio_onboarding_checklists (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id text not null,
  item_key text not null,
  title text not null,
  description text,
  completed boolean not null default false,
  sort_order int not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists idx_studio_onboarding_unique on studio_onboarding_checklists(organization_id, user_id, item_key);
create index if not exists idx_studio_onboarding_user on studio_onboarding_checklists(user_id);

-- ═══════════════════════════════════════════════════════════════
-- 3. Brand configs and rulebooks
-- ═══════════════════════════════════════════════════════════════

create table if not exists studio_brand_configs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  palette jsonb not null default '{}'::jsonb,
  fonts jsonb not null default '{}'::jsonb,
  logo_url text,
  mood_descriptors jsonb not null default '[]'::jsonb,
  photography_style text,
  status text not null default 'active' check (status in ('active', 'draft', 'archived')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists idx_studio_brand_configs_org on studio_brand_configs(organization_id);

create table if not exists studio_brand_rulebooks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  brand_name text not null,
  tagline text,
  mission_statement text,
  origin_story text,
  industry_category text,
  visual_identity jsonb not null default '{}'::jsonb,
  voice_tone jsonb not null default '{}'::jsonb,
  audience jsonb not null default '{}'::jsonb,
  content_pillars jsonb not null default '[]'::jsonb,
  competitive_positioning jsonb not null default '{}'::jsonb,
  design_preferences jsonb not null default '{}'::jsonb,
  ai_context_summary text,
  status text not null default 'active' check (status in ('active', 'draft', 'archived')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists idx_studio_brand_rulebooks_org on studio_brand_rulebooks(organization_id);

create table if not exists studio_brand_asset_packs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  brand_id uuid references brands(id) on delete set null,
  name text not null,
  pack_type text not null default 'starter',
  assets jsonb not null default '[]'::jsonb,
  status text not null default 'active',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_brand_asset_packs_org on studio_brand_asset_packs(organization_id);

-- ═══════════════════════════════════════════════════════════════
-- 4. Assets and media
-- ═══════════════════════════════════════════════════════════════

-- Extend existing assets table with studio-specific fields
alter table assets add column if not exists title text;
alter table assets add column if not exists format text default 'feed';
alter table assets add column if not exists campaign_id uuid;
alter table assets add column if not exists template_family text;
alter table assets add column if not exists copy_headline text;
alter table assets add column if not exists copy_subline text;
alter table assets add column if not exists copy_body text;
alter table assets add column if not exists pipeline_stage text default 'draft';
alter table assets add column if not exists approval_status text default 'pending';
alter table assets add column if not exists quality_status text default 'draft';
alter table assets add column if not exists version_number int not null default 1;
alter table assets add column if not exists locked_fields jsonb not null default '[]'::jsonb;
alter table assets add column if not exists item_images jsonb not null default '[]'::jsonb;
alter table assets add column if not exists review_notes text;
alter table assets add column if not exists rejection_reason text;
alter table assets add column if not exists created_by text;
alter table assets add column if not exists assigned_to text;
alter table assets add column if not exists source_pack_id uuid;

create index if not exists idx_assets_campaign on assets(campaign_id);
create index if not exists idx_assets_pipeline on assets(pipeline_stage);
create index if not exists idx_assets_approval on assets(approval_status);
create index if not exists idx_assets_created_by on assets(created_by);

create table if not exists studio_asset_versions (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references assets(id) on delete cascade,
  version_number int not null default 1,
  snapshot jsonb not null default '{}'::jsonb,
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_asset_versions_asset on studio_asset_versions(asset_id);

create table if not exists studio_media_assets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  asset_id uuid references assets(id) on delete set null,
  name text not null,
  url text not null,
  mime_type text,
  width int,
  height int,
  size_bytes bigint,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_media_assets_org on studio_media_assets(organization_id);

create table if not exists studio_asset_packs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  pack_type text not null default 'starter',
  assets jsonb not null default '[]'::jsonb,
  status text not null default 'active',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_asset_packs_org on studio_asset_packs(organization_id);

-- ═══════════════════════════════════════════════════════════════
-- 5. Templates and template families
-- ═══════════════════════════════════════════════════════════════

-- Extend existing template_families table
alter table template_families add column if not exists family_key text;
alter table template_families add column if not exists display_name text;
alter table template_families add column if not exists composition_type text default 'default';
alter table template_families add column if not exists format text default 'feed';
alter table template_families add column if not exists entity_type text default 'universal';
alter table template_families add column if not exists color_mode text;
alter table template_families add column if not exists typography_mode text;
alter table template_families add column if not exists composition_rules jsonb not null default '{}'::jsonb;
alter table template_families add column if not exists typography_rules jsonb not null default '{}'::jsonb;
alter table template_families add column if not exists sort_order int not null default 0;

-- Extend existing templates table
alter table templates add column if not exists template_data jsonb not null default '{}'::jsonb;
alter table templates add column if not exists tags text[] not null default '{}'::text[];

-- ═══════════════════════════════════════════════════════════════
-- 6. Campaigns and related tables
-- ═══════════════════════════════════════════════════════════════

create table if not exists studio_campaigns (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  status text not null default 'draft' check (status in ('draft', 'active', 'paused', 'completed', 'archived')),
  objective text,
  target_audience text,
  positioning text,
  proof_points text,
  tone text,
  campaign_cta text,
  offers text,
  required_formats jsonb not null default '[]'::jsonb,
  design_schools jsonb not null default '[]'::jsonb,
  brand_rules text,
  source_material text,
  brief_approval_status text not null default 'draft' check (brief_approval_status in ('draft', 'approved', 'needs_revision')),
  output_families jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_campaigns_org on studio_campaigns(organization_id);
create index if not exists idx_studio_campaigns_status on studio_campaigns(status);

create table if not exists studio_campaign_belief_paths (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references studio_campaigns(id) on delete cascade,
  step_number int not null,
  belief_text text not null,
  evidence_type text,
  sort_order int not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_campaign_belief_paths_campaign on studio_campaign_belief_paths(campaign_id);

create table if not exists studio_campaign_ctas (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references studio_campaigns(id) on delete cascade,
  label text not null,
  action text,
  url text,
  placement text,
  sort_order int not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_campaign_ctas_campaign on studio_campaign_ctas(campaign_id);

create table if not exists studio_campaign_strategy_nodes (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references studio_campaigns(id) on delete cascade,
  node_type text not null,
  label text not null,
  content text,
  position_x int default 0,
  position_y int default 0,
  sort_order int not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_campaign_strategy_nodes_campaign on studio_campaign_strategy_nodes(campaign_id);

create table if not exists studio_campaign_strategy_edges (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references studio_campaigns(id) on delete cascade,
  source_node_id uuid not null,
  target_node_id uuid not null,
  label text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_campaign_strategy_edges_campaign on studio_campaign_strategy_edges(campaign_id);

create table if not exists studio_campaign_message_pillars (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references studio_campaigns(id) on delete cascade,
  name text not null,
  description text,
  channel_rules jsonb not null default '{}'::jsonb,
  sort_order int not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_campaign_message_pillars_campaign on studio_campaign_message_pillars(campaign_id);

create table if not exists studio_campaign_message_rules (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references studio_campaigns(id) on delete cascade,
  pillar_id uuid references studio_campaign_message_pillars(id) on delete set null,
  channel text not null,
  tone_adjustment text,
  mandatory_phrases jsonb not null default '[]'::jsonb,
  banned_words jsonb not null default '[]'::jsonb,
  style_rules jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_campaign_message_rules_campaign on studio_campaign_message_rules(campaign_id);

-- ═══════════════════════════════════════════════════════════════
-- 7. Brand sources, connectors, source packs
-- ═══════════════════════════════════════════════════════════════

create table if not exists studio_connectors (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  connector_type text not null,
  display_name text not null,
  config jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('active', 'inactive', 'error')),
  last_sync_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_connectors_org on studio_connectors(organization_id);

create table if not exists studio_source_packs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete set null,
  user_id text,
  name text not null,
  description text,
  content_type text not null default 'article',
  primary_intent text not null default 'introduce',
  output_format text not null default 'feed',
  entities jsonb not null default '[]'::jsonb,
  assets jsonb not null default '[]'::jsonb,
  claims jsonb not null default '[]'::jsonb,
  confidence int not null default 0,
  open_count int not null default 0,
  last_opened_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_source_packs_org on studio_source_packs(organization_id);

create table if not exists studio_source_assets (
  id uuid primary key default gen_random_uuid(),
  source_pack_id uuid not null references studio_source_packs(id) on delete cascade,
  asset_type text not null,
  url text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_source_assets_pack on studio_source_assets(source_pack_id);

create table if not exists studio_source_entities (
  id uuid primary key default gen_random_uuid(),
  source_pack_id uuid not null references studio_source_packs(id) on delete cascade,
  entity_type text not null,
  name text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_source_entities_pack on studio_source_entities(source_pack_id);

create table if not exists studio_source_claims (
  id uuid primary key default gen_random_uuid(),
  source_pack_id uuid not null references studio_source_packs(id) on delete cascade,
  claim_text text not null,
  evidence text,
  confidence int not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_source_claims_pack on studio_source_claims(source_pack_id);

create table if not exists studio_dna_suggestions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  axis text not null,
  value text not null,
  confidence int not null default 0,
  source text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_dna_suggestions_org on studio_dna_suggestions(organization_id);

create table if not exists studio_sync_runs (
  id uuid primary key default gen_random_uuid(),
  connector_id uuid not null references studio_connectors(id) on delete cascade,
  status text not null default 'running' check (status in ('running', 'completed', 'failed')),
  records_synced int not null default 0,
  errors jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists idx_studio_sync_runs_connector on studio_sync_runs(connector_id);

create table if not exists studio_readiness_dimensions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  dimension_key text not null,
  label text not null,
  score int not null default 0,
  max_score int not null default 100,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_readiness_dimensions_org on studio_readiness_dimensions(organization_id);

-- ═══════════════════════════════════════════════════════════════
-- 8. Notifications
-- ═══════════════════════════════════════════════════════════════

create table if not exists studio_notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id text not null,
  type text not null,
  title text not null,
  body text not null,
  data jsonb not null default '{}'::jsonb,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_notifications_org on studio_notifications(organization_id);
create index if not exists idx_studio_notifications_user on studio_notifications(user_id);
create index if not exists idx_studio_notifications_read on studio_notifications(read);

create table if not exists studio_notification_settings (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  organization_id uuid not null references organizations(id) on delete cascade,
  mute_sounds boolean not null default false,
  email_digest boolean not null default true,
  push_enabled boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists idx_studio_notification_settings_unique on studio_notification_settings(user_id, organization_id);

create table if not exists studio_notification_campaign_filters (
  id uuid primary key default gen_random_uuid(),
  notification_settings_id uuid not null references studio_notification_settings(id) on delete cascade,
  campaign_id uuid not null,
  muted boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists studio_email_digest_queue (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  organization_id uuid not null references organizations(id) on delete cascade,
  notification_ids jsonb not null default '[]'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  scheduled_at timestamptz not null,
  sent_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_email_digest_queue_status on studio_email_digest_queue(status);

-- ═══════════════════════════════════════════════════════════════
-- 9. Workflow
-- ═══════════════════════════════════════════════════════════════

create table if not exists studio_workflow_rules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  trigger_event text not null,
  conditions jsonb not null default '{}'::jsonb,
  actions jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_workflow_rules_org on studio_workflow_rules(organization_id);

create table if not exists studio_workflow_executions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  rule_id uuid not null references studio_workflow_rules(id) on delete cascade,
  status text not null default 'running' check (status in ('running', 'completed', 'failed')),
  result jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_workflow_executions_org on studio_workflow_executions(organization_id);
create index if not exists idx_studio_workflow_executions_rule on studio_workflow_executions(rule_id);

create table if not exists studio_scheduled_jobs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  job_type text not null,
  status text not null default 'active' check (status in ('active', 'paused', 'completed', 'cancelled')),
  config jsonb not null default '{}'::jsonb,
  next_run_at timestamptz,
  last_run_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_scheduled_jobs_org on studio_scheduled_jobs(organization_id);
create index if not exists idx_studio_scheduled_jobs_next on studio_scheduled_jobs(next_run_at);

-- ═══════════════════════════════════════════════════════════════
-- 10. Content (calendar, briefs, formats, plugins)
-- ═══════════════════════════════════════════════════════════════

create table if not exists studio_content_calendar_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  title text not null,
  description text,
  event_date timestamptz not null,
  asset_id uuid references assets(id) on delete set null,
  status text not null default 'scheduled' check (status in ('scheduled', 'published', 'cancelled')),
  event_type text not null default 'manual',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_content_calendar_events_org on studio_content_calendar_events(organization_id);
create index if not exists idx_studio_content_calendar_events_date on studio_content_calendar_events(event_date);

create table if not exists studio_brief_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  requester_id text not null,
  title text not null,
  description text,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'approved', 'rejected', 'completed')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  requested_formats jsonb not null default '[]'::jsonb,
  due_date timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_brief_requests_org on studio_brief_requests(organization_id);
create index if not exists idx_studio_brief_requests_status on studio_brief_requests(status);

create table if not exists studio_format_variants (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  format_type text not null,
  dimensions jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_format_variants_org on studio_format_variants(organization_id);

create table if not exists studio_plugins (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  plugin_key text not null,
  display_name text not null,
  enabled boolean not null default false,
  config jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_plugins_org on studio_plugins(organization_id);

create table if not exists studio_org_policies (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  policy_key text not null,
  policy_value jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists idx_studio_org_policies_unique on studio_org_policies(organization_id, policy_key);

create table if not exists studio_audit_log (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  actor_id text not null,
  action text not null,
  resource_type text not null,
  resource_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_audit_log_org on studio_audit_log(organization_id);
create index if not exists idx_studio_audit_log_actor on studio_audit_log(actor_id);

create table if not exists studio_approval_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  asset_id uuid not null references assets(id) on delete cascade,
  requester_id text not null,
  reviewer_id text,
  status text not null default 'pending' check (status in ('pending', 'in_review', 'approved', 'rejected', 'needs_revision')),
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_approval_requests_org on studio_approval_requests(organization_id);
create index if not exists idx_studio_approval_requests_asset on studio_approval_requests(asset_id);

create table if not exists studio_approval_comments (
  id uuid primary key default gen_random_uuid(),
  approval_request_id uuid not null references studio_approval_requests(id) on delete cascade,
  author_id text not null,
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_approval_comments_request on studio_approval_comments(approval_request_id);

create table if not exists studio_canvas_comments (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references assets(id) on delete cascade,
  author_id text not null,
  content text not null,
  position_x int default 0,
  position_y int default 0,
  resolved boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_canvas_comments_asset on studio_canvas_comments(asset_id);

-- ═══════════════════════════════════════════════════════════════
-- 11. Analytics and publishing
-- ═══════════════════════════════════════════════════════════════

create table if not exists studio_performance_metrics (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  asset_id uuid references assets(id) on delete set null,
  channel text not null,
  metric_date date not null,
  impressions int not null default 0,
  clicks int not null default 0,
  engagements int not null default 0,
  conversions int not null default 0,
  spend numeric(12,2) not null default 0,
  revenue numeric(12,2) not null default 0,
  reach int not null default 0,
  video_views int not null default 0,
  avg_watch_time numeric(8,2) not null default 0,
  ctr numeric(6,4) not null default 0,
  cpc numeric(12,2) not null default 0,
  roas numeric(6,2) not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_performance_metrics_org on studio_performance_metrics(organization_id);
create index if not exists idx_studio_performance_metrics_asset on studio_performance_metrics(asset_id);
create index if not exists idx_studio_performance_metrics_date on studio_performance_metrics(metric_date);

create table if not exists studio_publish_connectors (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  channel_type text not null,
  config jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('active', 'inactive', 'error')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_publish_connectors_org on studio_publish_connectors(organization_id);

create table if not exists studio_publish_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  asset_id uuid references assets(id) on delete set null,
  connector_id uuid references studio_publish_connectors(id) on delete set null,
  channel text not null,
  status text not null default 'pending' check (status in ('pending', 'published', 'failed')),
  external_url text,
  error_message text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_publish_logs_org on studio_publish_logs(organization_id);

create table if not exists studio_analytics_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  event_type text not null,
  event_data jsonb not null default '{}'::jsonb,
  user_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_analytics_events_org on studio_analytics_events(organization_id);
create index if not exists idx_studio_analytics_events_type on studio_analytics_events(event_type);

-- ═══════════════════════════════════════════════════════════════
-- 12. Admin tables
-- ═══════════════════════════════════════════════════════════════

create table if not exists admin_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null default '{}'::jsonb,
  category text not null default 'general',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_admin_settings_category on admin_settings(category);

create table if not exists admin_settings_audit (
  id uuid primary key default gen_random_uuid(),
  setting_id uuid references admin_settings(id) on delete set null,
  actor_id text not null,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_admin_settings_audit_setting on admin_settings_audit(setting_id);

create table if not exists admin_notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  type text not null default 'info',
  read boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_admin_notifications_read on admin_notifications(read);

create table if not exists admin_learning_loop (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  insight text not null,
  source text not null,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_admin_learning_loop_status on admin_learning_loop(status);

create table if not exists admin_rollout_phases (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  status text not null default 'draft' check (status in ('draft', 'active', 'paused', 'completed')),
  target_percentage int not null default 0,
  feature_flags jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists admin_library_versions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  status text not null default 'draft' check (status in ('draft', 'testing', 'live', 'deprecated')),
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists admin_specimens (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete set null,
  design_school_id uuid references design_schools(id) on delete set null,
  template_id uuid references templates(id) on delete set null,
  title text,
  description text,
  status text not null default 'needs_review' check (status in ('needs_review', 'approved', 'rejected')),
  specimen_data jsonb not null default '{}'::jsonb,
  atoms jsonb not null default '{}'::jsonb,
  review_state text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_admin_specimens_org on admin_specimens(organization_id);
create index if not exists idx_admin_specimens_status on admin_specimens(status);

create table if not exists admin_test_harness (
  id uuid primary key default gen_random_uuid(),
  test_type text not null,
  status text not null default 'pending' check (status in ('pending', 'running', 'completed', 'failed')),
  results jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists admin_test_reviews (
  id uuid primary key default gen_random_uuid(),
  test_harness_id uuid references admin_test_harness(id) on delete cascade,
  reviewer_id text,
  verdict text,
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists admin_test_shadow_diffs (
  id uuid primary key default gen_random_uuid(),
  test_harness_id uuid references admin_test_harness(id) on delete cascade,
  field_path text not null,
  expected_value text,
  actual_value text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists admin_disciplines (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  description text,
  weight int not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists admin_matrix_rows (
  id uuid primary key default gen_random_uuid(),
  discipline_id uuid not null references admin_disciplines(id) on delete cascade,
  dimension_key text not null,
  dimension_value text not null,
  weight int not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_admin_matrix_rows_discipline on admin_matrix_rows(discipline_id);

create table if not exists admin_library_atoms (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references admin_library_versions(id) on delete cascade,
  atom_key text not null,
  atom_value jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_admin_library_atoms_version on admin_library_atoms(version_id);

create table if not exists admin_golden_set_runs (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'running' check (status in ('running', 'completed', 'failed')),
  results jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ═══════════════════════════════════════════════════════════════
-- 13. CMS tables
-- ═══════════════════════════════════════════════════════════════

create table if not exists cms_site_settings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  site_name text not null,
  site_description text,
  primary_color text,
  logo_url text,
  favicon_url text,
  custom_css text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists idx_cms_site_settings_org on cms_site_settings(organization_id);

create table if not exists cms_pages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  title text not null,
  slug text not null,
  content jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  meta_title text,
  meta_description text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists idx_cms_pages_slug on cms_pages(organization_id, slug);

create table if not exists cms_article_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists cms_articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null,
  content text not null,
  excerpt text,
  category_id uuid references cms_article_categories(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  featured_image text,
  featured boolean not null default false,
  view_count int not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_cms_articles_slug on cms_articles(slug);
create index if not exists idx_cms_articles_status on cms_articles(status);
create index if not exists idx_cms_articles_category on cms_articles(category_id);

-- ═══════════════════════════════════════════════════════════════
-- 14. Support tables
-- ═══════════════════════════════════════════════════════════════

create table if not exists support_tickets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete set null,
  user_id text not null,
  email text not null,
  subject text not null,
  body text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_support_tickets_org on support_tickets(organization_id);
create index if not exists idx_support_tickets_user on support_tickets(user_id);
create index if not exists idx_support_tickets_status on support_tickets(status);

create table if not exists support_avoided_tickets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete set null,
  user_id text,
  query text not null,
  suggested_answer text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_support_avoided_tickets_org on support_avoided_tickets(organization_id);

-- ═══════════════════════════════════════════════════════════════
-- 15. Payment providers
-- ═══════════════════════════════════════════════════════════════

create table if not exists payment_providers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete set null,
  provider text not null,
  is_enabled boolean not null default false,
  config jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_payment_providers_org on payment_providers(organization_id);

-- ═══════════════════════════════════════════════════════════════
-- 16. Profiles (Supabase-compatible structure)
-- ═══════════════════════════════════════════════════════════════

create table if not exists profiles (
  id text primary key,
  email text not null,
  full_name text,
  display_name text,
  avatar_url text,
  bio text,
  plan text not null default 'starter' check (plan in ('starter', 'creator', 'team')),
  onboarding_completed boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Mark migration as applied
insert into schema_migrations (version, applied_at) values ('004_studio_tables', now()) on conflict do nothing;