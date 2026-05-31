-- Migration 013: Canvas Instance Versions
-- v1.0 — Version history for every saved canvas instance state

CREATE TABLE IF NOT EXISTS studio_canvas_instance_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  canvas_instance_id UUID NOT NULL,
  brand_id UUID NOT NULL,
  brand_design_system_id UUID NOT NULL,
  template_family_id UUID NOT NULL,
  version_number INTEGER NOT NULL,
  version_label TEXT,
  change_summary TEXT,
  editable_document_json JSONB NOT NULL DEFAULT '{}',
  qa_snapshot_json JSONB NOT NULL DEFAULT '{}',
  modified_layers_json JSONB NOT NULL DEFAULT '[]',
  provenance_json JSONB NOT NULL DEFAULT '{}',
  created_by_user_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_canvas_instance_versions_org ON studio_canvas_instance_versions(organization_id);
CREATE INDEX IF NOT EXISTS idx_canvas_instance_versions_instance ON studio_canvas_instance_versions(canvas_instance_id);
CREATE INDEX IF NOT EXISTS idx_canvas_instance_versions_brand ON studio_canvas_instance_versions(brand_id);
CREATE INDEX IF NOT EXISTS idx_canvas_instance_versions_version ON studio_canvas_instance_versions(version_number);
CREATE INDEX IF NOT EXISTS idx_canvas_instance_versions_created_at ON studio_canvas_instance_versions(created_at);

CREATE UNIQUE INDEX IF NOT EXISTS idx_canvas_instance_versions_unique ON studio_canvas_instance_versions(canvas_instance_id, version_number);