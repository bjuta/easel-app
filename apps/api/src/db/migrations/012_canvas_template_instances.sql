-- Migration 012: Canvas Template Instances
-- v0.9 — Editable canvas instances from promoted template families

CREATE TABLE IF NOT EXISTS studio_canvas_template_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  brand_id UUID NOT NULL,
  brand_design_system_id UUID NOT NULL,
  template_family_id UUID NOT NULL,
  source_render_id UUID,
  source_qa_run_id UUID,
  name TEXT NOT NULL,
  surface TEXT NOT NULL,
  format_target TEXT NOT NULL,
  status TEXT DEFAULT 'draft',
  canvas_document_json JSONB NOT NULL DEFAULT '{}',
  editable_document_json JSONB NOT NULL DEFAULT '{}',
  qa_snapshot_json JSONB NOT NULL DEFAULT '{}',
  provenance_json JSONB NOT NULL DEFAULT '{}',
  created_by_user_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_canvas_instances_org ON studio_canvas_template_instances(organization_id);
CREATE INDEX IF NOT EXISTS idx_canvas_instances_brand ON studio_canvas_template_instances(brand_id);
CREATE INDEX IF NOT EXISTS idx_canvas_instances_bds ON studio_canvas_template_instances(brand_design_system_id);
CREATE INDEX IF NOT EXISTS idx_canvas_instances_family ON studio_canvas_template_instances(template_family_id);
CREATE INDEX IF NOT EXISTS idx_canvas_instances_status ON studio_canvas_template_instances(status);
CREATE INDEX IF NOT EXISTS idx_canvas_instances_created_at ON studio_canvas_template_instances(created_at);