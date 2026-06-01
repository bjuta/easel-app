create extension if not exists pgcrypto;

-- ═══════════════════════════════════════════════════════════════
-- 015_art_direction_review_activation.sql
-- Adds activation tracking to studio_art_direction_reviews
-- so the training-data admin page can see approved vs active
-- state at the individual record level.
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE studio_art_direction_reviews
ADD COLUMN IF NOT EXISTS activation_status TEXT NOT NULL DEFAULT 'unactivated'
  CHECK (activation_status IN ('unactivated', 'activating', 'active', 'deactivating', 'deactivated')),
ADD COLUMN IF NOT EXISTS activated_knowledge_id UUID,
ADD COLUMN IF NOT EXISTS activated_knowledge_type TEXT,
ADD COLUMN IF NOT EXISTS activated_by_user_id UUID,
ADD COLUMN IF NOT EXISTS activated_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS activation_batch_id TEXT;

CREATE INDEX IF NOT EXISTS idx_art_direction_reviews_activation_status ON studio_art_direction_reviews(activation_status);
CREATE INDEX IF NOT EXISTS idx_art_direction_reviews_knowledge_id ON studio_art_direction_reviews(activated_knowledge_id);

-- Mark migration
INSERT INTO schema_migrations (version, applied_at) 
VALUES ('015_art_direction_review_activation.sql', NOW()) 
ON CONFLICT DO NOTHING;