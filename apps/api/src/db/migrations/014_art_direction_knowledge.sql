create extension if not exists pgcrypto;

-- ═══════════════════════════════════════════════════════════════
-- 014_art_direction_knowledge.sql
-- Creates canonical knowledge tables for the art direction
-- activation pipeline. Each table stores active knowledge records
-- that have been promoted from approved review items.
-- ═══════════════════════════════════════════════════════════════

-- Activation logs
CREATE TABLE IF NOT EXISTS art_direction_activation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  research_pack_id UUID,
  review_item_id UUID,
  activated_by_user_id UUID,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  action TEXT NOT NULL DEFAULT 'activate' CHECK (action IN ('activate', 'deactivate', 'update')),
  activation_report JSONB NOT NULL DEFAULT '{}',
  rollback_token TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activation_logs_org ON art_direction_activation_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_activation_logs_pack ON art_direction_activation_logs(research_pack_id);
CREATE INDEX IF NOT EXISTS idx_activation_logs_review ON art_direction_activation_logs(review_item_id);
CREATE INDEX IF NOT EXISTS idx_activation_logs_action ON art_direction_activation_logs(action);

-- Constitutions
CREATE TABLE IF NOT EXISTS art_direction_constitutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  research_pack_id UUID,
  source_review_id UUID,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '1.0',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  payload_json JSONB NOT NULL DEFAULT '{}',
  provenance_json JSONB NOT NULL DEFAULT '{}',
  payload_checksum TEXT,
  activated_by_user_id UUID,
  activated_at TIMESTAMPTZ,
  deactivated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_constitutions_org ON art_direction_constitutions(organization_id);
CREATE INDEX IF NOT EXISTS idx_constitutions_status ON art_direction_constitutions(status);
CREATE INDEX IF NOT EXISTS idx_constitutions_key ON art_direction_constitutions(key);
CREATE INDEX IF NOT EXISTS idx_constitutions_source_review ON art_direction_constitutions(source_review_id);

-- Taxonomies
CREATE TABLE IF NOT EXISTS art_direction_taxonomies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  research_pack_id UUID,
  source_review_id UUID,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '1.0',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  payload_json JSONB NOT NULL DEFAULT '{}',
  provenance_json JSONB NOT NULL DEFAULT '{}',
  payload_checksum TEXT,
  activated_by_user_id UUID,
  activated_at TIMESTAMPTZ,
  deactivated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_taxonomies_org ON art_direction_taxonomies(organization_id);
CREATE INDEX IF NOT EXISTS idx_taxonomies_status ON art_direction_taxonomies(status);
CREATE INDEX IF NOT EXISTS idx_taxonomies_key ON art_direction_taxonomies(key);
CREATE INDEX IF NOT EXISTS idx_taxonomies_source_review ON art_direction_taxonomies(source_review_id);

-- Reference Schools
CREATE TABLE IF NOT EXISTS art_direction_reference_schools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  research_pack_id UUID,
  source_review_id UUID,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '1.0',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  payload_json JSONB NOT NULL DEFAULT '{}',
  provenance_json JSONB NOT NULL DEFAULT '{}',
  payload_checksum TEXT,
  activated_by_user_id UUID,
  activated_at TIMESTAMPTZ,
  deactivated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ref_schools_org ON art_direction_reference_schools(organization_id);
CREATE INDEX IF NOT EXISTS idx_ref_schools_status ON art_direction_reference_schools(status);
CREATE INDEX IF NOT EXISTS idx_ref_schools_key ON art_direction_reference_schools(key);
CREATE INDEX IF NOT EXISTS idx_ref_schools_source_review ON art_direction_reference_schools(source_review_id);

-- Surface Systems
CREATE TABLE IF NOT EXISTS art_direction_surface_systems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  research_pack_id UUID,
  source_review_id UUID,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '1.0',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  payload_json JSONB NOT NULL DEFAULT '{}',
  provenance_json JSONB NOT NULL DEFAULT '{}',
  payload_checksum TEXT,
  activated_by_user_id UUID,
  activated_at TIMESTAMPTZ,
  deactivated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_surface_systems_org ON art_direction_surface_systems(organization_id);
CREATE INDEX IF NOT EXISTS idx_surface_systems_status ON art_direction_surface_systems(status);
CREATE INDEX IF NOT EXISTS idx_surface_systems_key ON art_direction_surface_systems(key);
CREATE INDEX IF NOT EXISTS idx_surface_systems_source_review ON art_direction_surface_systems(source_review_id);

-- Specimens
CREATE TABLE IF NOT EXISTS art_direction_specimens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  research_pack_id UUID,
  source_review_id UUID,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '1.0',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  payload_json JSONB NOT NULL DEFAULT '{}',
  provenance_json JSONB NOT NULL DEFAULT '{}',
  payload_checksum TEXT,
  activated_by_user_id UUID,
  activated_at TIMESTAMPTZ,
  deactivated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_specimens_org ON art_direction_specimens(organization_id);
CREATE INDEX IF NOT EXISTS idx_specimens_status ON art_direction_specimens(status);
CREATE INDEX IF NOT EXISTS idx_specimens_key ON art_direction_specimens(key);
CREATE INDEX IF NOT EXISTS idx_specimens_source_review ON art_direction_specimens(source_review_id);

-- Schemas
CREATE TABLE IF NOT EXISTS art_direction_schemas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  research_pack_id UUID,
  source_review_id UUID,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '1.0',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  payload_json JSONB NOT NULL DEFAULT '{}',
  provenance_json JSONB NOT NULL DEFAULT '{}',
  payload_checksum TEXT,
  activated_by_user_id UUID,
  activated_at TIMESTAMPTZ,
  deactivated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schemas_org ON art_direction_schemas(organization_id);
CREATE INDEX IF NOT EXISTS idx_schemas_status ON art_direction_schemas(status);
CREATE INDEX IF NOT EXISTS idx_schemas_key ON art_direction_schemas(key);
CREATE INDEX IF NOT EXISTS idx_schemas_source_review ON art_direction_schemas(source_review_id);

-- Examples
CREATE TABLE IF NOT EXISTS art_direction_examples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  research_pack_id UUID,
  source_review_id UUID,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '1.0',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  payload_json JSONB NOT NULL DEFAULT '{}',
  provenance_json JSONB NOT NULL DEFAULT '{}',
  payload_checksum TEXT,
  activated_by_user_id UUID,
  activated_at TIMESTAMPTZ,
  deactivated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_examples_org ON art_direction_examples(organization_id);
CREATE INDEX IF NOT EXISTS idx_examples_status ON art_direction_examples(status);
CREATE INDEX IF NOT EXISTS idx_examples_key ON art_direction_examples(key);
CREATE INDEX IF NOT EXISTS idx_examples_source_review ON art_direction_examples(source_review_id);

-- Mark migration
INSERT INTO schema_migrations (version, applied_at) 
VALUES ('014_art_direction_knowledge.sql', NOW()) 
ON CONFLICT DO NOTHING;