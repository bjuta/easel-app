create extension if not exists pgcrypto;

-- ═══════════════════════════════════════════════════════════════
-- 016_production_stabilization_fixes.sql
-- Adds missing columns discovered during production stabilization:
-- 1. activation_report to studio_research_packs (pack activation stores report)
-- 2. deactivated_by_user_id / deactivated_at to art_direction_activation_logs
--    (deactivation logs need their own tracking columns)
-- ═══════════════════════════════════════════════════════════════

-- studio_research_packs: activation_report
ALTER TABLE studio_research_packs
ADD COLUMN IF NOT EXISTS activation_report JSONB DEFAULT '{}'::jsonb;

-- art_direction_activation_logs: deactivation columns
ALTER TABLE art_direction_activation_logs
ADD COLUMN IF NOT EXISTS deactivated_by_user_id UUID,
ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ;

-- Mark migration
INSERT INTO schema_migrations (version, applied_at)
VALUES ('016_production_stabilization_fixes.sql', NOW())
ON CONFLICT DO NOTHING;