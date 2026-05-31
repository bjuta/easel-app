import { apiFetch } from "./http";
import type { ApiResult, ApiListResult } from "./types";

// ═══════════════════════════════════════════════════════════════
//  Art Direction API Service
//  All CRUD routes through Easel API. No direct Supabase access.
//  Mock fallback only in DEV and only when explicitly enabled.
// ═══════════════════════════════════════════════════════════════

const USE_MOCK =
  import.meta.env.DEV &&
  import.meta.env.VITE_USE_ART_DIRECTION_MOCK === "true";

// ─── Types ─────────────────────────────────────────────────────

export interface BrandDesignSystem {
  id: string;
  organizationId: string;
  brandId: string;
  name: string;
  version: string;
  status: "draft" | "needs_review" | "approved" | "rejected" | "archived" | "outdated";
  reviewStatus?: "draft" | "needs_review" | "approved" | "rejected" | "archived" | "outdated";
  confidence: number;
  createdAt: string;
  updatedAt: string;
  brandSummary: Record<string, unknown>;
  artDirectionDna: Record<string, unknown>;
  tokens: Record<string, unknown>;
  compositionRules: Record<string, unknown>;
  surfaceRules: Record<string, unknown>;
  ctaSystem: Record<string, unknown>;
  qualityGates: Record<string, unknown>;
  templateBriefs: Record<string, unknown>[];
  templateBriefsStatus?: Record<string, unknown>;
  reviewNotes?: string;
  // v0.4 generation fields
  payloadJson?: Record<string, unknown>;
  provenanceJson?: Record<string, unknown>;
  sourceKnowledgeUsed?: SourceKnowledgeItem[];
  risks?: string[];
  unresolvedQuestions?: string[];
  requiresHumanApproval?: boolean;
  aiJobId?: string;
  generatedAt?: string;
}

export interface GenerateBrandDesignSystemInput {
  organizationId: string;
  brandId: string;
  name: string;
  onboardingInput: Record<string, unknown>;
  sourcePackIds?: string[];
  requiredSurfaces?: string[];
  preferredReferenceSchools?: string[];
  excludedReferenceSchools?: string[];
  preferredProvider?: string;
  preferredModel?: string;
}

export interface GenerateBrandDesignSystemResult {
  brandDesignSystemId: string;
  jobId: string;
  confidence: number;
  requiresHumanApproval: boolean;
  missingSurfaces?: number;
}

export interface SourceKnowledgeItem {
  type: string;
  id: string;
  name: string;
  version: string;
  relevance: string;
  fieldsUsed?: string[];
}

export interface ReviewFlag {
  category: string;
  severity: "info" | "warning" | "critical";
  message: string;
  context?: string;
}

export interface ActiveKnowledgeStatus {
  hasKnowledge: boolean;
  referenceSchoolCount: number;
  surfaceSystemCount: number;
  taxonomyCount: number;
  specimenCount: number;
  hasConstitution: boolean;
  schemaCount: number;
  exampleCount: number;
}

export interface ResearchPack {
  id: string;
  organizationId: string;
  name: string;
  version: string;
  status:
    | "uploaded"
    | "imported"
    | "mapped"
    | "reviewed"
    | "approved"
    | "activated"
    | "validation_failed";
  importedBy?: string;
  importedAt?: string;
  reviewStatus: "pending" | "in_review" | "approved" | "rejected";
  numReferenceSchools: number;
  numSpecimens: number;
  numSurfaces: number;
  validationReport?: Record<string, unknown>;
  mappingReport?: Record<string, unknown>;
  filePath?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewQueueItem {
  id: string;
  organizationId: string;
  researchPackId?: string;
  itemType:
    | "token_change"
    | "composition_rule"
    | "surface_rule"
    | "cta_intent"
    | "quality_gate"
    | "template_brief"
    | "research_pack"
    | "constitution"
    | "taxonomy"
    | "reference_school"
    | "surface_system"
    | "specimen"
    | "schema"
    | "example";
  itemId: string;
  itemName: string;
  source?: string;
  sourcePath?: string;
  confidence?: number;
  riskLevel?: "low" | "medium" | "high";
  status: "pending" | "approved" | "rejected" | "needs_changes";
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  reviewNotes?: string;
  payloadJson?: Record<string, unknown>;
  provenanceJson?: Record<string, unknown>;
  validationWarnings?: Array<{ code: string; message: string }>;
}

export interface SurfaceConstraint {
  surfaceId: string;
  allowedTokens: string[];
  forbiddenTokens: string[];
  requiredTokens: string[];
  minContrast: number;
  maxContrast: number;
  safeZone: { top: number; bottom: number; left: number; right: number };
  aspectRatios: string[];
  motionRules: Record<string, unknown>;
}

export interface BrandDesignSystemCreateInput {
  organizationId: string;
  brandId: string;
  name: string;
  brandSummary: Record<string, unknown>;
  artDirectionDna: Record<string, unknown>;
  tokens: Record<string, unknown>;
  compositionRules: Record<string, unknown>;
  surfaceRules: Record<string, unknown>;
  ctaSystem: Record<string, unknown>;
  qualityGates: Record<string, unknown>;
  templateBriefs: Record<string, unknown>[];
}

export interface UploadResearchPackResult {
  packId: string;
  name: string;
  version: string;
  status: string;
  reviewStatus: string;
  validationReport: Record<string, unknown>;
  filePath: string;
  fileChecksum: string;
  fileSizeBytes: number;
  uploadedBy: string;
  uploadedAt: string;
  counts: {
    referenceSchools: number;
    surfaceSystems: number;
    taxonomies: number;
    specimens: number;
    examples: number;
    assetReferences: number;
  };
  reviewItems: Array<{
    itemType: string;
    itemId: string;
    itemName: string;
    riskLevel: string;
    source: string;
  }>;
  blockingErrors: string[];
  warnings: string[];
  manifest: Record<string, unknown> | null;
}

export interface MappingResult {
  packId: string;
  mappedCount: number;
  skippedCount: number;
  failedCount: number;
  failures: Array<{ path: string; reason: string }>;
  warnings: Array<{ path: string; code: string; message: string }>;
  duplicateConflicts: Array<{ key: string; existingPackId: string; itemType: string }>;
  reviewItemIds: string[];
  schemaVersions: string[];
  mappingReport: {
    engineVersion: string;
    mappedAt: string;
    mappedBy: string;
    counts: {
      mapped: number;
      skipped: number;
      failed: number;
    };
    byType: Record<string, number>;
    failures: Array<{ path: string; reason: string }>;
    warnings: Array<{ path: string; code: string; message: string }>;
    duplicateConflicts: Array<{ key: string; existingPackId: string; itemType: string }>;
    reviewItemIds: string[];
    schemaVersions: string[];
    totalFiles: number;
    dryRun: boolean;
  };
}

export interface ArtDirectionValidationReport {
  engineVersion: string;
  valid: boolean;
  manifest: Record<string, unknown> | null;
  counts: {
    referenceSchools: number;
    surfaceSystems: number;
    taxonomies: number;
    specimens: number;
    examples: number;
    assetReferences: number;
  };
  missingSections: string[];
  invalidJsonFiles: string[];
  unsupportedExtensions: string[];
  missingRightsItems: string[];
  blockingErrors: Array<{ code: string; message: string; path?: string }>;
  warnings: Array<{ code: string; message: string; path?: string }>;
  info: Array<{ code: string; message: string; path?: string }>;
  fileList: string[];
  totalFiles: number;
}

export interface ActivationResult {
  success: boolean;
  packId: string;
  activated: boolean;
  activationBatchId: string;
  activatedCounts: Record<string, number>;
  skippedCounts: Record<string, number>;
  conflictCounts: Record<string, number>;
  canonicalRecordIds: string[];
  updatedRecordIds: string[];
  sourceReviewIds: string[];
  skippedReasons: Array<{ reviewId: string; reason: string }>;
  conflicts: Array<{ key: string; version: string; type: string; reason: string }>;
  activationReport: Record<string, unknown>;
  error?: string;
}

export interface DeactivationResult {
  success: boolean;
  packId: string;
  deactivatedAt: string;
  deactivatedByUserId: string;
  archivedCount: number;
  error?: string;
}

export interface KnowledgeItem {
  id: string;
  organizationId: string;
  researchPackId: string;
  sourceReviewId?: string;
  key: string;
  name?: string;
  version: string;
  status: "active" | "inactive" | "archived";
  payloadJson: Record<string, unknown>;
  provenanceJson: Record<string, unknown>;
  payloadChecksum?: string;
  activatedByUserId?: string;
  activatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Template Family Draft Types ──────────────────────────────

export interface CanvasLayer {
  id: string;
  type: 'text' | 'image' | 'shape' | 'cta' | 'group' | 'spacer';
  role: string;
  required: boolean;
  positionRule: string;
  tokenBindings?: Record<string, string>;
  constraints?: {
    maxCharacters?: number;
    minContrastRatio?: number;
    allowLineBreaks?: boolean;
    maxLines?: number;
    minFontSize?: number;
    maxFontSize?: number;
    aspectRatio?: string;
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
  };
  responsiveBehavior?: 'scale' | 'reflow' | 'hide' | 'fixed';
  zIndex?: number;
}

export interface CanvasBlueprint {
  baseFormat: string;
  width: number;
  height: number;
  safeZones?: Array<{ name: string; top: number; bottom: number; left: number; right: number }>;
  layers: CanvasLayer[];
}

export interface TemplateFamilyVariant {
  id: string;
  name: string;
  formatTarget: string;
  canvasBlueprint: CanvasBlueprint;
  modifications?: Array<{ layerId: string; change: string; reason: string }>;
}

export interface TemplateFamilyQualityGate {
  rule: string;
  check: string;
  severity: 'must' | 'should' | 'may';
  autoEnforceable?: boolean;
}

export interface TemplateFamilyDraft {
  id: string;
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  status: 'draft' | 'needs_review' | 'approved' | 'rejected' | 'archived';
  reviewStatus: 'draft' | 'needs_review' | 'approved' | 'rejected' | 'archived';
  key: string;
  name: string;
  surface: string;
  intent: string;
  formatTargets: string[];
  payloadJson: Record<string, unknown>;
  canvasBlueprintJson: CanvasBlueprint;
  provenanceJson: Record<string, unknown>;
  confidence?: number;
  aiJobId?: string;
  generatedAt?: string;
  createdByUserId?: string;
  createdAt: string;
  updatedAt: string;
  reviewNotes?: string;
}

export interface GenerateTemplateFamiliesInput {
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  selectedTemplateBriefIds?: string[];
  selectedSurfaces?: string[];
  selectedIntents?: string[];
  formatTargets?: string[];
  preferredProvider?: string;
  preferredModel?: string;
}

export interface GenerateTemplateFamiliesResult {
  templateFamilyDraftIds: string[];
  jobId: string;
  draftCount: number;
  confidence: number;
  requiresHumanApproval: boolean;
}

// ─── Promoted Template Family Types ─────────────────────────

export interface PromotedTemplateFamily {
  id: string;
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  templateFamilyDraftId: string;
  familyKey: string;
  displayName: string;
  surface: string;
  intent: string;
  formatTargets: string[];
  status: 'promoted' | 'active' | 'inactive' | 'archived';
  aiGenerated: boolean;
  canvasBlueprintJson: Record<string, unknown>;
  rulesJson: Record<string, unknown>;
  provenanceJson: Record<string, unknown>;
  sourceResearchPackIds: string[];
  sourceKnowledgeIds: string[];
  payloadChecksum?: string;
  promotedByUserId?: string;
  promotedAt: string;
  activatedByUserId?: string;
  activatedAt?: string;
  deactivatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PromoteTemplateFamilyResult {
  promotedTemplateFamilyId?: string;
  skipped?: boolean;
  conflict?: boolean;
  conflictReport?: {
    existingId: string;
    existingStatus: string;
    existingChecksum: string;
    incomingChecksum: string;
    identical: boolean;
    blocked: boolean;
    reason: string;
  };
  activationLog?: {
    userId: string;
    timestamp: string;
    sourceDraftId: string;
    sourceBrandSystemId: string;
    checksum: string;
    action: string;
    previousStatus: string;
    nextStatus: string;
    promotedTemplateFamilyId: string;
  };
}

export interface ActivationLogEntry {
  userId: string;
  timestamp: string;
  sourceDraftId: string;
  sourceBrandSystemId: string;
  checksum: string;
  action: 'promote' | 'activate' | 'deactivate';
  previousStatus: string;
  nextStatus: string;
  promotedTemplateFamilyId: string;
}

export interface TemplateFamilyActivationResult {
  success: boolean;
  activated?: boolean;
  activationLog?: ActivationLogEntry;
}

export interface TemplateFamilyDeactivationResult {
  success: boolean;
  deactivated?: boolean;
  activationLog?: ActivationLogEntry;
}

export interface ActivationReport {
  engineVersion: string;
  activationBatchId: string;
  activatedAt: string;
  activatedByUserId: string;
  activatedCounts: Record<string, number>;
  skippedCounts: Record<string, number>;
  conflictCounts: Record<string, number>;
  canonicalRecordIds: string[];
  updatedRecordIds: string[];
  sourceReviewIds: string[];
  skippedReasons: Array<{ reviewId: string; reason: string }>;
  conflicts: Array<{ key: string; version: string; type: string; reason: string }>;
  totalApproved: number;
  totalActivated: number;
  totalSkipped: number;
  totalConflicts: number;
  replaceExisting: boolean;
}

// ─── Canvas Blueprint Renderer Types ─────────────────────────

export interface CanvasDocumentLayer {
  id: string;
  type: 'text' | 'image' | 'logo' | 'shape' | 'cta' | 'group';
  role: string;
  required: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  styles?: Record<string, unknown>;
  contentBinding?: Record<string, unknown>;
  constraints?: Record<string, unknown>;
  responsiveBehavior?: 'scale' | 'reflow' | 'hide' | 'fixed';
  sourceBlueprintLayerId?: string;
}

export interface CanvasDocument {
  id: string;
  width: number;
  height: number;
  background?: Record<string, unknown>;
  safeZones?: Array<{ name: string; top: number; bottom: number; left: number; right: number }>;
  layers: CanvasDocumentLayer[];
  tokenBindings?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface RenderPreviewInput {
  formatTarget: string;
  sampleContent?: Record<string, unknown>;
  renderMode?: 'wireframe' | 'styled_preview';
}

export interface QualityGateResult {
  rule: string;
  passed: boolean;
  severity: 'must' | 'should' | 'may';
  message: string;
  autoEnforceable?: boolean;
  layerId?: string;
}

// ─── Canvas QA Types ─────────────────────────────────────────

export type QaSeverity = 'info' | 'warning' | 'error' | 'critical';
export type QaCategory = 'brand' | 'surface' | 'layout' | 'accessibility' | 'content' | 'cta' | 'logo' | 'typography' | 'color';
export type QaRuleSource = 'brand_design_system' | 'template_family' | 'surface_rule' | 'accessibility' | 'content';

export interface QaViolation {
  id: string;
  severity: QaSeverity;
  category: QaCategory;
  layerId?: string;
  ruleSource: QaRuleSource;
  message: string;
  whyItMatters: string;
  suggestedFix: string;
  autoFixable: boolean;
}

export interface QaCheckResult {
  category: string;
  passed: boolean;
  score?: number;
  violations?: QaViolation[];
}

export interface QaRecommendation {
  id: string;
  category: string;
  priority: 'high' | 'medium' | 'low';
  message: string;
  action: string;
  estimatedEffort?: 'quick' | 'medium' | 'substantial';
}

export interface QaAutoFixSuggestion {
  id: string;
  targetLayerId?: string;
  description: string;
  category: string;
  appliesTo: string;
  reason: string;
}

export interface CanvasQaInput {
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  templateFamilyId?: string;
  surface: string;
  formatTarget: string;
  canvasDocument: Record<string, unknown>;
  checkMode?: 'advisory' | 'strict';
}

export interface CanvasQaOutput {
  score: number;
  status: 'pass' | 'warning' | 'fail';
  summary: string;
  checks: QaCheckResult[];
  violations: QaViolation[];
  recommendations: QaRecommendation[];
  autoFixSuggestions: QaAutoFixSuggestion[];
  provenance: {
    checkerVersion: string;
    checkedAt: string;
    brandDesignSystemId: string;
    templateFamilyId?: string;
    surface: string;
    formatTarget: string;
    checkMode: string;
  };
}

export interface RenderPreviewOutput {
  templateFamilyId: string;
  formatTarget: string;
  renderMode: 'wireframe' | 'styled_preview';
  canvasDocument: CanvasDocument;
  warnings: string[];
  qualityGateResults: QualityGateResult[];
  qaResults?: CanvasQaOutput | null;
  provenance: {
    rendererVersion: string;
    renderedAt: string;
    sourceFamilyId: string;
    sourceBrandDesignSystemId: string;
    sourceDraftId: string;
    appliedVariant?: string;
  };
}

// ─── Mock fallback (DEV only) ─────────────────────────────────

async function simulateNetworkDelay(ms = 400): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let _mockBDS: BrandDesignSystem[] = [];
let _mockRP: ResearchPack[] = [];
let _mockRQ: ReviewQueueItem[] = [];
let _mockSC: SurfaceConstraint[] = [];

async function initMockData() {
  if (_mockBDS.length) return;
  const m = await import("@/mocks/artDirection");
  _mockBDS = [...m.mockBrandDesignSystems];
  _mockRP = [...m.mockResearchPacks];
  _mockRQ = [...m.mockReviewQueueItems];
  _mockSC = [...m.mockSurfaceConstraints];
}

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

// ─── Service ─────────────────────────────────────────────────────

export const ArtDirectionService = {
  // ── Brand Design Systems ─────────────────────────────────────

  async listBrandDesignSystems(
    organizationId: string
  ): Promise<ApiListResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(300);
      const filtered = _mockBDS.filter(
        (s) => s.organizationId === organizationId
      );
      return { data: filtered, error: null };
    }

    try {
      const result = await apiFetch<ApiListResult<BrandDesignSystem>>(
        `/v1/art-direction/brand-design-systems?organizationId=${encodeURIComponent(
          organizationId
        )}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getBrandDesignSystem(
    id: string
  ): Promise<ApiResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(200);
      const system = _mockBDS.find((s) => s.id === id);
      return {
        data: system || null,
        error: system ? null : "System not found",
      };
    }

    try {
      const result = await apiFetch<ApiResult<BrandDesignSystem>>(
        `/v1/art-direction/brand-design-systems/${encodeURIComponent(id)}`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async createBrandDesignSystemDraft(
    input: BrandDesignSystemCreateInput
  ): Promise<ApiResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(600);
      const newSystem: BrandDesignSystem = {
        id: `bds_${Date.now()}`,
        organizationId: input.organizationId,
        brandId: input.brandId,
        name: input.name,
        version: "1.0",
        status: "draft",
        confidence: 0.75,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        brandSummary: input.brandSummary,
        artDirectionDna: input.artDirectionDna,
        tokens: input.tokens,
        compositionRules: input.compositionRules,
        surfaceRules: input.surfaceRules,
        ctaSystem: input.ctaSystem,
        qualityGates: input.qualityGates,
        templateBriefs: input.templateBriefs,
      };
      _mockBDS.push(newSystem);
      return { data: newSystem, error: null };
    }

    try {
      const result = await apiFetch<ApiResult<BrandDesignSystem>>(
        "/v1/art-direction/brand-design-systems",
        { method: "POST", body: input }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateBrandDesignSystem(
    id: string,
    patch: Partial<BrandDesignSystem>
  ): Promise<ApiResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(400);
      const idx = _mockBDS.findIndex((s) => s.id === id);
      if (idx === -1) return { data: null, error: "System not found" };
      _mockBDS[idx] = {
        ..._mockBDS[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return { data: _mockBDS[idx], error: null };
    }

    try {
      const result = await apiFetch<ApiResult<BrandDesignSystem>>(
        `/v1/art-direction/brand-design-systems/${encodeURIComponent(id)}`,
        { method: "PATCH", body: patch }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async submitBrandDesignSystemForReview(
    id: string
  ): Promise<ApiResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      return this.updateBrandDesignSystem(id, { status: "needs_review" });
    }

    try {
      const result = await apiFetch<ApiResult<BrandDesignSystem>>(
        `/v1/art-direction/brand-design-systems/${encodeURIComponent(
          id
        )}/submit-review`,
        { method: "POST" }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async approveBrandDesignSystem(
    id: string
  ): Promise<ApiResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      return this.updateBrandDesignSystem(id, { status: "approved" });
    }

    try {
      const result = await apiFetch<ApiResult<BrandDesignSystem>>(
        `/v1/art-direction/brand-design-systems/${encodeURIComponent(
          id
        )}/approve`,
        { method: "POST" }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async rejectBrandDesignSystem(
    id: string
  ): Promise<ApiResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      return this.updateBrandDesignSystem(id, { status: "rejected" });
    }

    try {
      const result = await apiFetch<ApiResult<BrandDesignSystem>>(
        `/v1/art-direction/brand-design-systems/${encodeURIComponent(
          id
        )}/reject`,
        { method: "POST" }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async requestBrandDesignSystemChanges(
    id: string,
    notes?: string
  ): Promise<ApiResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      return this.updateBrandDesignSystem(id, { status: "draft", reviewNotes: notes });
    }
    try {
      const result = await apiFetch<ApiResult<BrandDesignSystem>>(
        `/v1/art-direction/brand-design-systems/${encodeURIComponent(id)}/request-changes`,
        { method: "POST", body: { notes } }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async generateBrandDesignSystem(
    input: GenerateBrandDesignSystemInput
  ): Promise<ApiResult<GenerateBrandDesignSystemResult>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(3000);
      const mockId = `bds_gen_${Date.now()}`;
      const newSystem: BrandDesignSystem = {
        id: mockId,
        organizationId: input.organizationId,
        brandId: input.brandId,
        name: input.name,
        version: "1.0",
        status: "draft",
        confidence: 0.82,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        brandSummary: (input.onboardingInput as Record<string, unknown>),
        artDirectionDna: {
          primaryReferenceSchool: "Information Design",
          secondaryReferenceSchools: ["Minimal Product"],
          forbiddenReferenceSchools: [],
          rationale: "Generated from active knowledge base.",
          coreVisualPromise: "Trust-led clarity",
          risks: ["Over-minimalism may feel cold"],
          whenToBreak: "Brand awareness campaigns",
          whenNotToBreak: "Trust-critical flows",
        },
        tokens: {},
        compositionRules: {},
        surfaceRules: {},
        ctaSystem: { intents: [] },
        qualityGates: { mustAlways: [], mustNever: [], needsHumanReviewWhen: [] },
        templateBriefs: [],
        requiresHumanApproval: true,
        generatedAt: new Date().toISOString(),
      };
      _mockBDS.push(newSystem);
      return {
        data: {
          brandDesignSystemId: mockId,
          jobId: `job_${Date.now()}`,
          confidence: 0.82,
          requiresHumanApproval: true,
        },
        error: null,
      };
    }

    try {
      const result = await apiFetch<ApiResult<GenerateBrandDesignSystemResult>>(
        "/v1/art-direction/brand-design-systems/generate",
        {
          method: "POST",
          body: input,
          timeoutMs: 180_000,
        }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async getBrandDesignSystemSourceKnowledge(
    id: string
  ): Promise<ApiListResult<SourceKnowledgeItem>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(400);
      return {
        data: [
          { type: "reference_school", id: "rs_1", name: "Information Design", version: "1.0", relevance: "primary", fieldsUsed: ["principles", "layout"] },
          { type: "surface_system", id: "ss_1", name: "Social Feed Surface", version: "1.0", relevance: "required surface match", fieldsUsed: ["constraints", "safeZones"] },
          { type: "constitution", id: "con_1", name: "Design Constitution v1", version: "1.0", relevance: "always included", fieldsUsed: ["principles", "prohibitions"] },
        ],
        error: null,
      };
    }
    try {
      const result = await apiFetch<ApiListResult<SourceKnowledgeItem>>(
        `/v1/art-direction/brand-design-systems/${encodeURIComponent(id)}/source-knowledge`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getActiveKnowledgeStatus(
    organizationId: string
  ): Promise<ApiResult<ActiveKnowledgeStatus>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(200);
      return {
        data: {
          hasKnowledge: false,
          referenceSchoolCount: 0,
          surfaceSystemCount: 0,
          taxonomyCount: 0,
          specimenCount: 0,
          hasConstitution: false,
          schemaCount: 0,
          exampleCount: 0,
        },
        error: null,
      };
    }
    try {
      const [rs, ss, tax, spec, con, sch, ex] = await Promise.all([
        apiFetch<{ data: unknown[]; count: number }>(`/v1/art-direction/reference-schools?organizationId=${encodeURIComponent(organizationId)}&limit=1`),
        apiFetch<{ data: unknown[]; count: number }>(`/v1/art-direction/surface-systems?organizationId=${encodeURIComponent(organizationId)}&limit=1`),
        apiFetch<{ data: unknown[]; count: number }>(`/v1/art-direction/taxonomies?organizationId=${encodeURIComponent(organizationId)}&limit=1`),
        apiFetch<{ data: unknown[]; count: number }>(`/v1/art-direction/specimens?organizationId=${encodeURIComponent(organizationId)}&limit=1`),
        apiFetch<{ data: unknown[]; count: number }>(`/v1/art-direction/constitutions?organizationId=${encodeURIComponent(organizationId)}&limit=1`),
        apiFetch<{ data: unknown[]; count: number }>(`/v1/art-direction/schemas?organizationId=${encodeURIComponent(organizationId)}&limit=1`),
        apiFetch<{ data: unknown[]; count: number }>(`/v1/art-direction/examples?organizationId=${encodeURIComponent(organizationId)}&limit=1`),
      ]);
      const referenceSchoolCount = rs.count ?? 0;
      const surfaceSystemCount = ss.count ?? 0;
      const taxonomyCount = tax.count ?? 0;
      const specimenCount = spec.count ?? 0;
      const hasConstitution = (con.count ?? 0) > 0;
      const schemaCount = sch.count ?? 0;
      const exampleCount = ex.count ?? 0;
      return {
        data: {
          hasKnowledge: referenceSchoolCount > 0 || surfaceSystemCount > 0 || hasConstitution,
          referenceSchoolCount,
          surfaceSystemCount,
          taxonomyCount,
          specimenCount,
          hasConstitution,
          schemaCount,
          exampleCount,
        },
        error: null,
      };
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // ── Research Packs ───────────────────────────────────────────

  async listResearchPacks(
    organizationId: string
  ): Promise<ApiListResult<ResearchPack>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(300);
      const filtered = _mockRP.filter(
        (p) => p.organizationId === organizationId
      );
      return { data: filtered, error: null };
    }

    try {
      const result = await apiFetch<ApiListResult<ResearchPack>>(
        `/v1/art-direction/research-packs?organizationId=${encodeURIComponent(
          organizationId
        )}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async uploadResearchPack(
    organizationId: string,
    file: File
  ): Promise<ApiResult<UploadResearchPackResult>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(1200);
      const newPack: ResearchPack = {
        id: `rp_${Date.now()}`,
        organizationId,
        name: file.name.replace(/\.zip$/i, ""),
        version: "1.0",
        status: "uploaded",
        reviewStatus: "pending",
        numReferenceSchools: 0,
        numSpecimens: 0,
        numSurfaces: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      _mockRP.push(newPack);
      return {
        data: {
          packId: newPack.id,
          name: newPack.name,
          version: "1.0",
          status: "uploaded",
          reviewStatus: "pending",
          validationReport: {},
          filePath: "",
          fileChecksum: "",
          fileSizeBytes: 0,
          uploadedBy: "",
          uploadedAt: new Date().toISOString(),
          counts: {
            referenceSchools: 0,
            surfaceSystems: 0,
            taxonomies: 0,
            specimens: 0,
            examples: 0,
            assetReferences: 0,
          },
          reviewItems: [],
          blockingErrors: [],
          warnings: [],
          manifest: null,
        },
        error: null,
      };
    }

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("organizationId", organizationId);

      const result = await apiFetch<ApiResult<UploadResearchPackResult>>(
        "/v1/art-direction/research-packs/upload",
        {
          method: "POST",
          body: formData,
          timeoutMs: 60_000,
        }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateResearchPackStatus(
    id: string,
    status: ResearchPack["status"],
    reviewStatus?: ResearchPack["reviewStatus"]
  ): Promise<ApiResult<ResearchPack>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(400);
      const idx = _mockRP.findIndex((p) => p.id === id);
      if (idx === -1) return { data: null, error: "Pack not found" };
      _mockRP[idx] = {
        ..._mockRP[idx],
        status,
        ...(reviewStatus ? { reviewStatus } : {}),
        updatedAt: new Date().toISOString(),
      };
      return { data: _mockRP[idx], error: null };
    }

    try {
      const result = await apiFetch<ApiResult<ResearchPack>>(
        `/v1/art-direction/research-packs/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: {
            status,
            ...(reviewStatus ? { reviewStatus } : {}),
          },
        }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async mapResearchPack(
    id: string,
    options?: { dryRun?: boolean; skipExistingKeys?: boolean }
  ): Promise<ApiResult<MappingResult>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(2000);
      const pack = _mockRP.find((p) => p.id === id);
      if (!pack) return { data: null, error: "Pack not found" };
      const result: MappingResult = {
        packId: id,
        mappedCount: 12,
        skippedCount: 0,
        failedCount: 0,
        failures: [],
        warnings: [],
        duplicateConflicts: [],
        reviewItemIds: [],
        schemaVersions: ["1.0"],
        mappingReport: {
          engineVersion: "0.2.0",
          mappedAt: new Date().toISOString(),
          mappedBy: "mock-user",
          counts: { mapped: 12, skipped: 0, failed: 0 },
          byType: { reference_school: 4, surface_system: 3, specimen: 5 },
          failures: [],
          warnings: [],
          duplicateConflicts: [],
          reviewItemIds: [],
          schemaVersions: ["1.0"],
          totalFiles: 20,
          dryRun: false,
        },
      };
      const idx = _mockRP.findIndex((p) => p.id === id);
      if (idx !== -1) _mockRP[idx] = { ..._mockRP[idx], status: "mapped" };
      return { data: result, error: null };
    }

    try {
      const result = await apiFetch<ApiResult<MappingResult>>(
        `/v1/art-direction/research-packs/${encodeURIComponent(id)}/map`,
        {
          method: "POST",
          body: options || {},
          timeoutMs: 120_000,
        }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async getResearchPackMappingReport(
    id: string
  ): Promise<ApiResult<MappingResult["mappingReport"]>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(500);
      return {
        data: {
          engineVersion: "0.2.0",
          mappedAt: new Date().toISOString(),
          mappedBy: "mock-user",
          counts: { mapped: 12, skipped: 0, failed: 0 },
          byType: { reference_school: 4, surface_system: 3, specimen: 5 },
          failures: [],
          warnings: [],
          duplicateConflicts: [],
          reviewItemIds: [],
          schemaVersions: ["1.0"],
          totalFiles: 20,
          dryRun: false,
        },
        error: null,
      };
    }

    try {
      const result = await apiFetch<ApiResult<MappingResult["mappingReport"]>>(
        `/v1/art-direction/research-packs/${encodeURIComponent(id)}/mapping-report`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async getResearchPackValidationReport(
    id: string
  ): Promise<ApiResult<ArtDirectionValidationReport>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(800);
      const pack = _mockRP.find((p) => p.id === id);
      if (!pack) return { data: null, error: "Pack not found" };

      const report: ArtDirectionValidationReport = {
        engineVersion: "0.1.0",
        valid: true,
        manifest: null,
        counts: {
          referenceSchools: pack.numReferenceSchools,
          surfaceSystems: pack.numSurfaces,
          taxonomies: 0,
          specimens: pack.numSpecimens,
          examples: 0,
          assetReferences: 0,
        },
        missingSections: [],
        invalidJsonFiles: [],
        unsupportedExtensions: [],
        missingRightsItems: [],
        blockingErrors: [],
        warnings: [],
        info: [],
        fileList: [],
        totalFiles: 0,
      };
      return { data: report, error: null };
    }

    try {
      const result = await apiFetch<ApiResult<ArtDirectionValidationReport>>(
        `/v1/art-direction/research-packs/${encodeURIComponent(
          id
        )}/validation-report`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // ── Review Queue ────────────────────────────────────────────

  async listArtDirectionReviewItems(
    organizationId: string
  ): Promise<ApiListResult<ReviewQueueItem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(300);
      const filtered = _mockRQ.filter(
        (i) => i.organizationId === organizationId
      );
      return { data: filtered, error: null };
    }

    try {
      const result = await apiFetch<ApiListResult<ReviewQueueItem>>(
        `/v1/art-direction/reviews?organizationId=${encodeURIComponent(
          organizationId
        )}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async reviewArtDirectionItem(
    id: string,
    action: "approve" | "reject" | "request_changes",
    notes?: string
  ): Promise<ApiResult<ReviewQueueItem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(400);
      const idx = _mockRQ.findIndex((i) => i.id === id);
      if (idx === -1) return { data: null, error: "Item not found" };

      const statusMap = {
        approve: "approved" as const,
        reject: "rejected" as const,
        request_changes: "needs_changes" as const,
      };

      _mockRQ[idx] = {
        ..._mockRQ[idx],
        status: statusMap[action],
        reviewNotes: notes || _mockRQ[idx].reviewNotes,
      };
      return { data: _mockRQ[idx], error: null };
    }

    try {
      const result = await apiFetch<ApiResult<ReviewQueueItem>>(
        `/v1/art-direction/reviews/${encodeURIComponent(id)}/action`,
        {
          method: "POST",
          body: { action, notes },
        }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateReviewItem(
    id: string,
    patch: Partial<ReviewQueueItem>
  ): Promise<ApiResult<ReviewQueueItem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(300);
      const idx = _mockRQ.findIndex((i) => i.id === id);
      if (idx === -1) return { data: null, error: "Item not found" };
      _mockRQ[idx] = {
        ..._mockRQ[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return { data: _mockRQ[idx], error: null };
    }

    try {
      const result = await apiFetch<ApiResult<ReviewQueueItem>>(
        `/v1/art-direction/reviews/${encodeURIComponent(id)}`,
        { method: "PATCH", body: patch }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async activateResearchPack(
    id: string,
    options?: { replaceExisting?: boolean }
  ): Promise<ApiResult<ActivationResult>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(2000);
      const idx = _mockRP.findIndex((p) => p.id === id);
      if (idx === -1) return { data: null, error: "Pack not found" };
      _mockRP[idx] = {
        ..._mockRP[idx],
        status: "activated",
        updatedAt: new Date().toISOString(),
      };
      const result: ActivationResult = {
        success: true,
        packId: id,
        activated: true,
        activationBatchId: `batch_${Date.now()}`,
        activatedCounts: { reference_school: 4, surface_system: 3, specimen: 5 },
        skippedCounts: {},
        conflictCounts: {},
        canonicalRecordIds: [],
        updatedRecordIds: [],
        sourceReviewIds: [],
        skippedReasons: [],
        conflicts: [],
        activationReport: {
          engineVersion: "0.3.0",
          activationBatchId: `batch_${Date.now()}`,
          activatedAt: new Date().toISOString(),
          activatedByUserId: "mock-user",
          totalApproved: 12,
          totalActivated: 12,
          totalSkipped: 0,
          totalConflicts: 0,
          replaceExisting: false,
        },
      };
      return { data: result, error: null };
    }

    try {
      const result = await apiFetch<ApiResult<ActivationResult>>(
        `/v1/art-direction/research-packs/${encodeURIComponent(id)}/activate`,
        {
          method: "POST",
          body: options || {},
          timeoutMs: 120_000,
        }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async deactivateResearchPack(
    id: string
  ): Promise<ApiResult<DeactivationResult>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(1500);
      const idx = _mockRP.findIndex((p) => p.id === id);
      if (idx === -1) return { data: null, error: "Pack not found" };
      _mockRP[idx] = {
        ..._mockRP[idx],
        status: "approved",
        updatedAt: new Date().toISOString(),
      };
      const result: DeactivationResult = {
        success: true,
        packId: id,
        deactivatedAt: new Date().toISOString(),
        deactivatedByUserId: "mock-user",
        archivedCount: 12,
      };
      return { data: result, error: null };
    }

    try {
      const result = await apiFetch<ApiResult<DeactivationResult>>(
        `/v1/art-direction/research-packs/${encodeURIComponent(id)}/deactivate`,
        {
          method: "POST",
          timeoutMs: 60_000,
        }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async getResearchPackActivationReport(
    id: string
  ): Promise<ApiResult<ActivationReport>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(500);
      return {
        data: {
          engineVersion: "0.3.0",
          activationBatchId: `batch_${Date.now()}`,
          activatedAt: new Date().toISOString(),
          activatedByUserId: "mock-user",
          activatedCounts: { reference_school: 4, surface_system: 3, specimen: 5 },
          skippedCounts: {},
          conflictCounts: {},
          canonicalRecordIds: [],
          updatedRecordIds: [],
          sourceReviewIds: [],
          skippedReasons: [],
          conflicts: [],
          totalApproved: 12,
          totalActivated: 12,
          totalSkipped: 0,
          totalConflicts: 0,
          replaceExisting: false,
        },
        error: null,
      };
    }

    try {
      const result = await apiFetch<ApiResult<ActivationReport>>(
        `/v1/art-direction/research-packs/${encodeURIComponent(id)}/activation-report`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // ── Active Knowledge ─────────────────────────────────────────

  async getKnowledgeReferenceSchools(
    organizationId: string
  ): Promise<ApiListResult<KnowledgeItem>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(300);
      return { data: [], error: null };
    }
    try {
      const result = await apiFetch<ApiListResult<KnowledgeItem>>(
        `/v1/art-direction/reference-schools?organizationId=${encodeURIComponent(organizationId)}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getKnowledgeSurfaceSystems(
    organizationId: string
  ): Promise<ApiListResult<KnowledgeItem>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(300);
      return { data: [], error: null };
    }
    try {
      const result = await apiFetch<ApiListResult<KnowledgeItem>>(
        `/v1/art-direction/surface-systems?organizationId=${encodeURIComponent(organizationId)}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getKnowledgeTaxonomies(
    organizationId: string
  ): Promise<ApiListResult<KnowledgeItem>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(300);
      return { data: [], error: null };
    }
    try {
      const result = await apiFetch<ApiListResult<KnowledgeItem>>(
        `/v1/art-direction/taxonomies?organizationId=${encodeURIComponent(organizationId)}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getKnowledgeSpecimens(
    organizationId: string
  ): Promise<ApiListResult<KnowledgeItem>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(300);
      return { data: [], error: null };
    }
    try {
      const result = await apiFetch<ApiListResult<KnowledgeItem>>(
        `/v1/art-direction/specimens?organizationId=${encodeURIComponent(organizationId)}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getKnowledgeConstitutions(
    organizationId: string
  ): Promise<ApiListResult<KnowledgeItem>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(300);
      return { data: [], error: null };
    }
    try {
      const result = await apiFetch<ApiListResult<KnowledgeItem>>(
        `/v1/art-direction/constitutions?organizationId=${encodeURIComponent(organizationId)}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getKnowledgeSchemas(
    organizationId: string
  ): Promise<ApiListResult<KnowledgeItem>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(300);
      return { data: [], error: null };
    }
    try {
      const result = await apiFetch<ApiListResult<KnowledgeItem>>(
        `/v1/art-direction/schemas?organizationId=${encodeURIComponent(organizationId)}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getKnowledgeExamples(
    organizationId: string
  ): Promise<ApiListResult<KnowledgeItem>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(300);
      return { data: [], error: null };
    }
    try {
      const result = await apiFetch<ApiListResult<KnowledgeItem>>(
        `/v1/art-direction/examples?organizationId=${encodeURIComponent(organizationId)}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  // ── Template Family Drafts ─────────────────────────────

  async generateTemplateFamilies(
    input: GenerateTemplateFamiliesInput
  ): Promise<ApiResult<GenerateTemplateFamiliesResult>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(3000);
      return {
        data: {
          templateFamilyDraftIds: [`tfd_${Date.now()}`],
          jobId: `job_${Date.now()}`,
          draftCount: 1,
          confidence: 0.82,
          requiresHumanApproval: true,
        },
        error: null,
      };
    }
    try {
      const result = await apiFetch<ApiResult<GenerateTemplateFamiliesResult>>(
        '/v1/art-direction/template-families/generate',
        { method: 'POST', body: input, timeoutMs: 180_000 }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async listTemplateFamilyDrafts(
    organizationId: string
  ): Promise<ApiListResult<TemplateFamilyDraft>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(300);
      return { data: [], error: null };
    }
    try {
      const result = await apiFetch<ApiListResult<TemplateFamilyDraft>>(
        `/v1/art-direction/template-family-drafts?organizationId=${encodeURIComponent(organizationId)}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getTemplateFamilyDraft(
    id: string
  ): Promise<ApiResult<TemplateFamilyDraft>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(200);
      return { data: null, error: 'Not found' };
    }
    try {
      const result = await apiFetch<ApiResult<TemplateFamilyDraft>>(
        `/v1/art-direction/template-family-drafts/${encodeURIComponent(id)}`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async submitTemplateFamilyDraftForReview(
    id: string
  ): Promise<ApiResult<TemplateFamilyDraft>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(300);
      return { data: null, error: null };
    }
    try {
      const result = await apiFetch<ApiResult<TemplateFamilyDraft>>(
        `/v1/art-direction/template-family-drafts/${encodeURIComponent(id)}/submit-review`,
        { method: 'POST' }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async approveTemplateFamilyDraft(
    id: string
  ): Promise<ApiResult<TemplateFamilyDraft>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(300);
      return { data: null, error: null };
    }
    try {
      const result = await apiFetch<ApiResult<TemplateFamilyDraft>>(
        `/v1/art-direction/template-family-drafts/${encodeURIComponent(id)}/approve`,
        { method: 'POST' }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async rejectTemplateFamilyDraft(
    id: string
  ): Promise<ApiResult<TemplateFamilyDraft>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(300);
      return { data: null, error: null };
    }
    try {
      const result = await apiFetch<ApiResult<TemplateFamilyDraft>>(
        `/v1/art-direction/template-family-drafts/${encodeURIComponent(id)}/reject`,
        { method: 'POST' }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async requestTemplateFamilyDraftChanges(
    id: string,
    notes?: string
  ): Promise<ApiResult<TemplateFamilyDraft>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(300);
      return { data: null, error: null };
    }
    try {
      const result = await apiFetch<ApiResult<TemplateFamilyDraft>>(
        `/v1/art-direction/template-family-drafts/${encodeURIComponent(id)}/request-changes`,
        { method: 'POST', body: { notes } }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // ── Promoted Template Families ─────────────────────────────

  async promoteTemplateFamilyDraft(
    id: string,
    options?: { replaceExisting?: boolean }
  ): Promise<ApiResult<PromoteTemplateFamilyResult>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(800);
      return {
        data: {
          promotedTemplateFamilyId: `ptf_${Date.now()}`,
          skipped: false,
          conflict: false,
        },
        error: null,
      };
    }
    try {
      const result = await apiFetch<ApiResult<PromoteTemplateFamilyResult>>(
        `/v1/art-direction/template-family-drafts/${encodeURIComponent(id)}/promote`,
        { method: 'POST', body: options || {} }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async listPromotedTemplateFamilies(
    organizationId: string,
    status?: string
  ): Promise<ApiListResult<PromotedTemplateFamily>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(300);
      return { data: [], error: null };
    }
    try {
      const qs = new URLSearchParams();
      qs.append('organizationId', organizationId);
      if (status) qs.append('status', status);
      const result = await apiFetch<ApiListResult<PromotedTemplateFamily>>(
        `/v1/art-direction/promoted-template-families?${qs.toString()}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getPromotedTemplateFamily(
    id: string
  ): Promise<ApiResult<PromotedTemplateFamily>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(200);
      return { data: null, error: 'Not found' };
    }
    try {
      const result = await apiFetch<ApiResult<PromotedTemplateFamily>>(
        `/v1/art-direction/promoted-template-families/${encodeURIComponent(id)}`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async activatePromotedTemplateFamily(
    id: string
  ): Promise<ApiResult<TemplateFamilyActivationResult>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(600);
      return {
        data: { success: true, activated: true },
        error: null,
      };
    }
    try {
      const result = await apiFetch<ApiResult<TemplateFamilyActivationResult>>(
        `/v1/art-direction/template-families/${encodeURIComponent(id)}/activate`,
        { method: 'POST' }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async deactivatePromotedTemplateFamily(
    id: string
  ): Promise<ApiResult<TemplateFamilyDeactivationResult>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(600);
      return {
        data: { success: true, deactivated: true },
        error: null,
      };
    }
    try {
      const result = await apiFetch<ApiResult<TemplateFamilyDeactivationResult>>(
        `/v1/art-direction/template-families/${encodeURIComponent(id)}/deactivate`,
        { method: 'POST' }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // ── Canvas Blueprint Render Preview ───────────────────────

  async renderTemplateFamilyPreview(
    id: string,
    input: RenderPreviewInput
  ): Promise<ApiResult<RenderPreviewOutput>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(1200);
      const width = input.formatTarget.includes('story') ? 1080 : 1080;
      const height = input.formatTarget.includes('story') ? 1920 : 1080;
      const mock: RenderPreviewOutput = {
        templateFamilyId: id,
        formatTarget: input.formatTarget,
        renderMode: input.renderMode || 'styled_preview',
        canvasDocument: {
          id: `mock_render_${id}`,
          width,
          height,
          background: { color: '#faf9f7', type: 'solid' },
          safeZones: [
            { name: 'top', top: 0, bottom: 60, left: 0, right: 0 },
            { name: 'bottom', top: height - 60, bottom: height, left: 0, right: 0 },
          ],
          layers: [
            {
              id: 'bg',
              type: 'shape',
              role: 'background',
              required: false,
              x: 0, y: 0, width, height,
              rotation: 0, zIndex: 0,
              styles: { backgroundColor: '#faf9f7' },
            },
            {
              id: 'headline',
              type: 'text',
              role: 'headline',
              required: true,
              x: 40, y: 80, width: width - 80, height: 80,
              rotation: 0, zIndex: 10,
              styles: { fontFamily: 'Inter', fontWeight: 700, fontSize: 36, color: '#2a1810' },
              contentBinding: { text: 'Sample Headline', role: 'headline' },
            },
            {
              id: 'image',
              type: 'image',
              role: 'hero',
              required: false,
              x: 40, y: 180, width: width - 80, height: height * 0.45,
              rotation: 0, zIndex: 5,
              styles: { backgroundColor: '#eceae6', display: 'flex', alignItems: 'center', justifyContent: 'center' },
              contentBinding: { placeholder: true, role: 'hero' },
            },
            {
              id: 'cta',
              type: 'cta',
              role: 'primary_cta',
              required: true,
              x: 40, y: height - 120, width: 180, height: 48,
              rotation: 0, zIndex: 20,
              styles: { backgroundColor: '#2a1810', color: '#ffffff', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 },
              contentBinding: { text: 'Click Here', action: 'placeholder' },
            },
          ],
          metadata: {
            renderMode: input.renderMode || 'styled_preview',
            formatTarget: input.formatTarget,
            layerCount: 4,
            warnings: 0,
          },
        },
        warnings: [],
        qualityGateResults: [
          { rule: 'Required layer "headline" present', passed: true, severity: 'must', message: 'Layer "headline" is present.', autoEnforceable: true, layerId: 'headline' },
          { rule: 'Required layer "cta" present', passed: true, severity: 'must', message: 'Layer "cta" is present.', autoEnforceable: true, layerId: 'cta' },
          { rule: 'CTA layer exists when CTA rules are defined', passed: true, severity: 'must', message: 'CTA layer is present.', autoEnforceable: true },
        ],
        provenance: {
          rendererVersion: '0.7.0',
          renderedAt: new Date().toISOString(),
          sourceFamilyId: id,
          sourceBrandDesignSystemId: 'mock_bds',
          sourceDraftId: 'mock_draft',
        },
      };
      return { data: mock, error: null };
    }
    try {
      const result = await apiFetch<ApiResult<RenderPreviewOutput>>(
        `/v1/art-direction/template-families/${encodeURIComponent(id)}/render-preview`,
        { method: 'POST', body: input, timeoutMs: 30_000 }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // ── Canvas QA ─────────────────────────────────────────────

  async runCanvasQaCheck(
    input: CanvasQaInput
  ): Promise<ApiResult<CanvasQaOutput>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(800);
      const mock: CanvasQaOutput = {
        score: 82,
        status: 'warning',
        summary: '0 errors, 2 warnings, 1 info. Score: 82/100.',
        checks: [
          { category: 'Brand', passed: true, score: 0.95 },
          { category: 'Surface', passed: true, score: 0.9 },
          { category: 'Layout', passed: true, score: 0.85 },
          { category: 'Accessibility', passed: false, score: 0.7 },
          { category: 'Content', passed: true, score: 0.9 },
        ],
        violations: [
          {
            id: 'v1', severity: 'warning', category: 'accessibility',
            layerId: 'headline', ruleSource: 'accessibility',
            message: 'Text layer "headline" contrast ratio 3.8:1 fails WCAG AA.',
            whyItMatters: 'Low contrast text is unreadable for users with visual impairments.',
            suggestedFix: 'Increase text color contrast against background.',
            autoFixable: true,
          },
          {
            id: 'v2', severity: 'warning', category: 'layout',
            ruleSource: 'template_family',
            message: 'Multiple layers share the same z-index value.',
            whyItMatters: 'Duplicate z-index may cause unpredictable rendering order.',
            suggestedFix: 'Assign unique z-index values to each layer.',
            autoFixable: true,
          },
          {
            id: 'v3', severity: 'info', category: 'layout',
            ruleSource: 'template_family',
            message: 'Layer extends into safe zone.',
            whyItMatters: 'Safe zones protect content from platform overlays.',
            suggestedFix: 'Reposition layer to respect safe zone margins.',
            autoFixable: true,
          },
        ],
        recommendations: [
          {
            id: 'r1', category: 'accessibility', priority: 'high',
            message: 'Contrast ratio below WCAG AA threshold.',
            action: 'Increase text color contrast to achieve 4.5:1 ratio.',
            estimatedEffort: 'quick',
          },
        ],
        autoFixSuggestions: [
          {
            id: 'af1', targetLayerId: 'headline',
            description: 'Increase contrast ratio to 4.5:1',
            category: 'accessibility', appliesTo: 'headline',
            reason: 'WCAG AA contrast failure',
          },
        ],
        provenance: {
          checkerVersion: '0.8.0',
          checkedAt: new Date().toISOString(),
          brandDesignSystemId: input.brandDesignSystemId,
          templateFamilyId: input.templateFamilyId,
          surface: input.surface,
          formatTarget: input.formatTarget,
          checkMode: input.checkMode || 'advisory',
        },
      };
      return { data: mock, error: null };
    }
    try {
      const result = await apiFetch<ApiResult<CanvasQaOutput>>(
        '/v1/art-direction/canvas-documents/check',
        { method: 'POST', body: input, timeoutMs: 30_000 }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // ── Surface Constraints ─────────────────────────────────────

  async getSurfaceConstraints(
    surfaceId: string
  ): Promise<ApiResult<SurfaceConstraint>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(200);
      const constraint = _mockSC.find((c) => c.surfaceId === surfaceId);
      return {
        data: constraint || null,
        error: constraint ? null : "Surface not found",
      };
    }

    try {
      const result = await apiFetch<ApiResult<SurfaceConstraint>>(
        `/v1/design-schools/surface-constraints/${encodeURIComponent(
          surfaceId
        )}`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },
};

export type {
  BrandDesignSystem,
  ResearchPack,
  ReviewQueueItem,
  SurfaceConstraint,
  BrandDesignSystemCreateInput,
  ArtDirectionValidationReport,
  UploadResearchPackResult,
  MappingResult,
  ActivationResult,
  DeactivationResult,
  KnowledgeItem,
  ActivationReport,
  GenerateBrandDesignSystemInput,
  GenerateBrandDesignSystemResult,
  SourceKnowledgeItem,
  ReviewFlag,
  ActiveKnowledgeStatus,
  TemplateFamilyDraft,
  CanvasBlueprint,
  CanvasLayer,
  TemplateFamilyVariant,
  TemplateFamilyQualityGate,
  GenerateTemplateFamiliesInput,
  GenerateTemplateFamiliesResult,
  PromotedTemplateFamily,
  PromoteTemplateFamilyResult,
  ActivationLogEntry,
  TemplateFamilyActivationResult,
  TemplateFamilyDeactivationResult,
  CanvasDocument,
  CanvasDocumentLayer,
  RenderPreviewInput,
  RenderPreviewOutput,
  QualityGateResult,
  CanvasQaInput,
  CanvasQaOutput,
  QaViolation,
  QaCheckResult,
  QaRecommendation,
  QaAutoFixSuggestion,
};