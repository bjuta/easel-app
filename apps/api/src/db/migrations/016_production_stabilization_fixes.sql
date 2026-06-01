create extension if not exists pgcrypto;

-- 016_production_stabilization_fixes.sql
-- Idempotent production stabilization for art-direction activation.
-- Safe to re-run against production databases.

-- studio_research_packs: activation_report is written by activateResearchPack().
ALTER TABLE studio_research_packs
  ADD COLUMN IF NOT EXISTS activation_report JSONB DEFAULT '{}'::jsonb;

-- art_direction_activation_logs: activation/deactivation audit fields.
ALTER TABLE art_direction_activation_logs
  ADD COLUMN IF NOT EXISTS deactivated_by_user_id UUID,
  ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS review_item_id UUID;

-- The individual review-item activation path looks up activation logs by review item.
CREATE INDEX IF NOT EXISTS idx_art_direction_activation_logs_review_item_id
  ON art_direction_activation_logs(review_item_id);

-- Mark migration. This assumes schema_migrations.version is unique.
INSERT INTO schema_migrations (version, applied_at)
VALUES ('016_production_stabilization_fixes.sql', NOW())
ON CONFLICT DO NOTHING;
