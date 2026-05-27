export interface Connector {
  id: number;
  organization_id: number;
  connector_key: string;
  connector_type: string;
  display_name: string;
  status: "healthy" | "needs_review" | "syncing" | "failed" | "expired" | "disconnected";
  last_synced_at: string | null;
  last_health_checked_at: string | null;
  items_found: number;
  settings: Record<string, unknown>;
  health_results?: Record<string, unknown>;
}

export interface SourceEntity {
  id: number;
  title: string;
  entity_type: string;
  freshness: "current" | "stale" | "expired";
  confidence: number;
  source: string;
  usable: boolean;
  needs_review: boolean;
  content_preview?: string;
}

export interface SourceAsset {
  id: number;
  thumbnail: string;
  asset_type: string;
  dimensions: string;
  quality_score: number;
  rights_status: "approved" | "needs_review" | "restricted";
  freshness: string;
  approval_state: "approved" | "needs_review" | "restricted" | "excluded";
  source?: string;
  file_url?: string;
}

export interface SourceClaim {
  id: number;
  claim_text: string;
  evidence: string;
  confidence: number;
  freshness: string;
  status: "pending" | "active" | "needs_review" | "expired" | "rejected";
  source?: string;
}

export interface DNASuggestion {
  id: string;
  category: string;
  signal: string;
  confidence: number;
  status: "pending" | "accepted" | "ignored";
}

export interface SyncRun {
  id: number;
  connector_id?: number;
  status: string;
  started_at: string;
  finished_at: string | null;
  items_seen: number;
  items_created: number;
  items_updated: number;
  items_failed: number;
  error_message: string | null;
}

export interface ReadinessDimension {
  name: string;
  score: number;
  strong: string;
  missing: string;
  action: string;
}

export interface SourcePackPreview {
  id: string;
  title: string;
  intent: string;
  entity_count: number;
  asset_count: number;
  claim_count: number;
  confidence: number;
  sufficiency: string;
}

export interface ConnectorTypeDef {
  key: string;
  title: string;
  description: string;
  icon: string;
  mvp: boolean;
  status: "available" | "coming_soon" | "needs_setup";
}