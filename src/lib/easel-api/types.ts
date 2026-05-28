// === Domain Entities ===

export interface EaselOrganization {
  id: number;
  name: string;
  slug: string;
  plan: "starter" | "creator" | "team";
  description?: string | null;
  status?: string;
  created_by?: string | null;
  industry?: string | null;
  art_direction_vibe?: string | null;
  website_url?: string | null;
  team_size?: string | null;
  creative_tone?: string | null;
  logo_url: string | null;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface EaselOrganizationMember {
  id: number;
  organization_id: number;
  user_id: string;
  role: "owner" | "admin" | "editor" | "viewer";
  created_at: string;
}

export interface EaselProfile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  plan: "starter" | "creator" | "team";
  created_at: string;
}

// === Brand Entities ===

export interface EaselBrandRulebook {
  id?: number;
  organization_id?: number;
  brand_name: string;
  tagline: string;
  mission_statement: string;
  origin_story: string;
  industry_category: string;
  visual_identity: Record<string, unknown>;
  voice_tone: Record<string, unknown>;
  audience: Record<string, unknown>;
  content_pillars: Record<string, unknown>[];
  competitive_positioning: Record<string, unknown>;
  design_preferences: Record<string, unknown>;
  ai_context_summary: string;
  status: string;
  created_at?: string;
  updated_at?: string;
}

export interface EaselBrandConfig {
  id: number;
  organization_id: number;
  palette: Record<string, unknown>;
  fonts: Record<string, unknown>;
  logo_url: string | null;
  status: string;
  [key: string]: unknown;
}

// === Asset Entities ===

export type AssetFormat =
  | "feed"
  | "story"
  | "portrait"
  | "banner"
  | "carousel"
  | "square"
  | "video"
  | "email"
  | "landing";

export type PipelineStage =
  | "published"
  | "draft"
  | "in_progress"
  | "review"
  | "approved"
  | "exported"
  | "archived";

export type ApprovalStatus =
  | "draft"
  | "archived"
  | "pending"
  | "in_review"
  | "approved"
  | "rejected"
  | "needs_revision";

export interface EaselAsset {
  [key: string]: unknown;
  id: number;
  organization_id: number | string;
  title: string;
  format: string;
  campaign_id: number | null;
  template_family: string;
  copy_headline: string;
  copy_subline: string;
  copy_body: string | null;
  pipeline_stage: PipelineStage;
  approval_status: ApprovalStatus;
  quality_status: string;
  version_number: number;
  locked_fields: string[];
  item_images: string[];
  review_notes: string | null;
  rejection_reason: string | null;
  created_by: string | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface EaselAssetVersion {
  id: number;
  asset_id: number;
  version_number: number;
  snapshot: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
}

// === Campaign Entities ===

export interface EaselCampaign {
  [key: string]: unknown;
  id: number;
  organization_id: number;
  name: string;
  description: string | null;
  status: string;
  objective: string | null;
  target_audience: string | null;
  positioning: string | null;
  proof_points: string | null;
  tone: string | null;
  campaign_cta: string | null;
  offers: string | null;
  required_formats: string[] | null;
  design_schools: string[] | null;
  brand_rules: string | null;
  source_material: string | null;
  brief_approval_status: string;
  output_families: Record<string, unknown>[] | null;
  created_at: string;
  updated_at: string;
}

// === Generation Entities ===

export type GenerationJobStatus =
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export type GenerationJobType =
  | "campaign"
  | "artwork"
  | "specimen"
  | "template"
  | "export"
  | "source_sync"
  | "unknown";

export interface GenerationJob {
  id: string;
  type: GenerationJobType;
  status: GenerationJobStatus;
  progress: number;
  message?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  result?: unknown;
  resultIds?: string[];
  error?: string | null;
  metadata?: Record<string, unknown>;
}

export interface GenerationMetadata {
  promptVersion: string;
  modelUsed: string;
  inputBrief: string;
  brandRulesUsed: string;
  designSchoolUsed: string;
  templateFamilyUsed: string;
  sourceAssetsUsed: string[];
  outputVersion: number;
  reviewStatus: string;
  approvalRejectionReason: string | null;
  generationCost: number;
  generationTime: number;
}

// === Review Entities ===

export type ReviewStatus =
  | "draft"
  | "generated"
  | "pending_review"
  | "approved"
  | "rejected"
  | "needs_revision"
  | "exported"
  | "used_in_campaign";

export interface EaselApprovalRequest {
  id: number;
  organization_id: number;
  asset_id: number;
  requester_id: string;
  reviewer_id: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// === Export Entities ===

export interface ExportOptions {
  format: AssetFormat;
  quality: "draft" | "standard" | "high";
  includeSafeZones: boolean;
  watermark: boolean;
  dimensions: { width: number; height: number };
}

export type ExportJobStatus =
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export type ExportFormat = "png" | "jpg" | "pdf" | "zip" | "unknown";

export interface ExportJob {
  id: string;
  organizationId: string | number;
  assetId?: string | number;
  sourceId?: string | number;
  sourceType?: string;
  format: ExportFormat;
  status: ExportJobStatus;
  progress: number;
  message?: string;
  downloadUrl?: string;
  fileUrl?: string;
  fileSize?: number;
  error?: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface CreateExportJobInput {
  organizationId: string | number;
  assetId?: string | number;
  sourceId?: string | number;
  sourceType?: string;
  format: ExportFormat;
  options?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface ListExportJobsInput {
  organizationId?: string | number;
  assetId?: string | number;
  status?: ExportJobStatus;
  type?: string;
  limit?: number;
  offset?: number;
}

// === Notification Types ===

export interface EaselNotification {
  id: number;
  organization_id: number;
  user_id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  read: boolean;
  created_at: string;
}

// === API Response Types ===

export interface ApiResult<T> {
  data: T | null;
  error: string | null;
}

export interface ApiListResult<T> {
  data: T[];
  error: string | null;
  count?: number;
}
